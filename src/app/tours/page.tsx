import { Navbar } from "@/components/Navbar";
import { ToursClient } from "@/components/ToursClient";
import { getOverview, getTours } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ToursPage() {
  const [toursResult, overviewResult] = await Promise.allSettled([
    getTours(),
    getOverview(),
  ]);

  const tours = toursResult.status === "fulfilled" ? toursResult.value : [];
  const overview =
    overviewResult.status === "fulfilled" ? overviewResult.value : null;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar asOf={overview?.asOf} />
      <ToursClient initialTours={tours} nextTourId={overview?.nextTour.id} />
    </div>
  );
}

