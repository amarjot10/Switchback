import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TourDetailClient } from "@/components/TourDetailClient";
import { getBookings, getOverview, getTours } from "@/lib/api";

export const dynamic = "force-dynamic";

interface TourDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function TourDetailPage({ params }: TourDetailPageProps) {
  const { id } = await params;

  const [tours, overviewResult] = await Promise.all([
    getTours(),
    getOverview().catch(() => null),
  ]);

  const tour = tours.find((item) => item.id === id);
  if (!tour) {
    notFound();
  }

  const bookingsData = await getBookings({
    tour: tour.id,
    sort: "newest",
    page: 1,
  });

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar asOf={overviewResult?.asOf} />
      <TourDetailClient
        initialTour={tour}
        initialTours={tours}
        bookings={bookingsData.items}
        totalBookings={bookingsData.total}
      />
    </div>
  );
}

