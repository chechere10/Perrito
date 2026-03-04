import { getTripById } from "@/actions/trips";
import { notFound } from "next/navigation";
import { TripForm } from "@/components/admin/trip-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarViajePage({ params }: PageProps) {
  const { id } = await params;
  const trip = await getTripById(id);

  if (!trip) notFound();

  return (
    <TripForm
      trip={{
        id: trip.id,
        name: trip.name,
        destination: trip.destination,
        country: trip.country,
        type: trip.type,
        departureDate: trip.departureDate,
        returnDate: trip.returnDate,
        hotel: trip.hotel,
        hotelStars: trip.hotelStars,
        meals: trip.meals,
        includesTours: trip.includesTours,
        pricePerPerson: trip.pricePerPerson,
        maxCapacity: trip.maxCapacity,
        status: trip.status,
        description: trip.description,
        itinerary: trip.itinerary,
        enrollmentDeadline: trip.enrollmentDeadline,
        tours: trip.tours.map((t) => ({
          id: t.id,
          dayNumber: t.dayNumber,
          name: t.name,
          description: t.description,
          included: t.included,
          extraCost: t.extraCost,
          images: t.images,
        })),
      }}
    />
  );
}
