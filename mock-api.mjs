/**
 * Switchback — local interview fixture. Node 20+ with no packages.
 * All data is fictional and resets on restart. Keep this server on localhost.
 */
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'))
const port = Number(process.env.PORT || 4317)
const pageSize = 8
const statuses = ['Confirmed', 'Pending', 'Cancelled']
const fold = text => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const tourFor = id => seed.tours.find(t => t.id === id)
let state
const reset = () => {
  state = { bookings: structuredClone(seed.bookings), keys: new Map(), fail: new Set(), created: 0 }
}
reset()

function seats(t) {
  const reserved = state.bookings.filter(b => b.tourId === t.id && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + b.riders, 0)
  return { ...t, reserved, remaining: t.capacity - reserved }
}
function price(b) {
  return { ...b, totalEUR: b.riders * tourFor(b.tourId).priceEUR }
}
function summary() {
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.parse(seed.asOf) - (13 - i) * 86400000).toISOString().slice(0, 10)
    return { date, count: state.bookings.filter(b => b.createdAt.startsWith(date)).length }
  })
  return {
    asOf: seed.asOf, days, nextTour: seats(seed.tours[0]),
    recent: state.bookings.slice(0, 5).map(price)
  }
}
async function jsonBody(req) {
  let data = ''
  for await (const part of req) {
    data += part
    if (data.length > 8192) throw new Error('Request exceeds 8 KB')
  }
  return JSON.parse(data)
}
function handleList(params, send) {
  const query = fold(params.get('q') || '')
  const tour = params.get('tour') || ''
  const status = params.get('status') || ''
  const sort = params.get('sort') || 'newest'
  const page = Number(params.get('page') ?? '1')
  if ((tour && !tourFor(tour)) || (status && !statuses.includes(status)) ||
      !['oldest', 'newest'].includes(sort) || !Number.isSafeInteger(page) || page < 1) {
    return send(400, { error: 'Invalid tour, status, sort or page.' })
  }
  const all = state.bookings
  const counts = Object.fromEntries(statuses.map(s => [s, all.filter(b => b.status === s).length]))
  const results = all.filter(b => (!tour || b.tourId === tour) && (!status || b.status === status)
    && [b.id, b.name, b.email].some(f => fold(f).includes(query)))
  if (sort === 'oldest') results.reverse()
  const start = (page - 1) * pageSize
  send(200, { items: results.slice(start, start + pageSize).map(price), total: results.length, page,
    pageSize, counts: { All: all.length, ...counts } })
}
async function createBooking(req, send) {
  const data = await jsonBody(req)
  const name = typeof data?.name === 'string' ? data.name.trim() : ''
  const email = typeof data?.email === 'string' ? data.email.trim() : ''
  const riders = data?.riders
  const t = tourFor(data?.tourId)
  const issues = {}
  if (!name || name.length > 80) issues.name = 'Use a name of 1–80 characters.'
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.email = 'Enter a valid email address.'
  if (!t) issues.tourId = 'Choose a tour.'
  if (!Number.isInteger(riders) || riders < 1 || riders > 6) issues.riders = 'Choose 1–6 riders.'
  if (Object.keys(issues).length) return send(422, { error: 'Check the form.', fields: issues })
  const key = req.headers['idempotency-key']
  const signature = JSON.stringify([name, email, t.id, riders])
  if (key && state.keys.has(key)) {
    const prev = state.keys.get(key)
    return prev.signature === signature ? send(200, price(prev.row))
      : send(409, { error: 'Use a different key for a different booking.' })
  }
  if (state.fail.delete('create')) return send(503, { error: 'The booking could not be saved. Try again.' })
  // Availability check and insert are synchronous, even for two overlapping requests.
  const { remaining } = seats(t)
  if (riders > remaining) return send(409, { error: 'Availability has changed.', remaining,
    fields: { riders: remaining === 0 ? 'Sold out. Select another tour.' :
      remaining === 1 ? 'Only 1 spot left. Choose 1 rider.' :
        'Only ' + remaining + ' spots left. Choose 1–' + remaining + ' riders.' } })
  const row = {
    id: 'SB-' + (1085 + state.created), name, email, tourId: t.id, riders, status: 'Pending',
    createdAt: new Date(Date.parse(seed.asOf) + state.created * 1000).toISOString()
  }
  state.bookings.unshift(row)
  state.created++
  if (key) state.keys.set(key, { row, signature })
  send(201, price(row))
}
const server = createServer(async (req, res) => {
  const send = (status, payload) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(payload === undefined ? undefined : JSON.stringify(payload))
  }
  try {
    const origin = req.headers.origin
    if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)) {
      return send(403, { error: 'This fixture only accepts local origins.' })
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      res.setHeader('Vary', 'Origin')
    }
    const { pathname, searchParams: params } = new URL(req.url, 'http://127.0.0.1')
    if (req.method === 'OPTIONS') return send(204)
    if (req.method === 'POST') {
      if (pathname === '/demo/reset') { reset(); return send(200, { reset: true }) }
      if (pathname === '/demo/fail-list' || pathname === '/demo/fail-create') {
        state.fail.add(pathname.split('-').at(-1))
        return send(200, { armed: pathname })
      }
      if (pathname === '/bookings') {
        await wait(650)
        return await createBooking(req, send)
      }
    }
    if (req.method === 'GET') {
      if (pathname === '/health') return send(200, { ok: true })
      if (pathname === '/bookings') {
        if (state.fail.delete('list')) return send(503, { error: 'Could not load bookings.' })
        const q = params.get('q')?.trim() || ''
        await wait(q.length === 1 ? 900 : q.length >= 3 ? 90 : 250)
        return handleList(params, send)
      }
      await wait(120)
      if (pathname === '/tours') return send(200, seed.tours.map(seats))
      if (pathname === '/overview') return send(200, summary())
      if (pathname.startsWith('/bookings/')) {
        const b = state.bookings.find(item => item.id === pathname.slice('/bookings/'.length))
        if (b) return send(200, price(b))
      }
    }
    return send(404, { error: 'Record or route not found.' })
  } catch (err) {
    if (!res.headersSent) send(400, { error: 'Invalid JSON request.' })
  }
})
server.listen(port, '127.0.0.1', () => console.log('Switchback ready at http://127.0.0.1:' + port))
