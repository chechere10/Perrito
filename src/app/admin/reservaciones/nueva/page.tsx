import { getClientsForSelect, getTripsForSelect } from "@/actions/reservations";
import { ReservationForm } from "@/components/admin/reservation-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Nueva Reservación | OPEN Admin",
};

export default async function NuevaReservacionPage() {
  const [clients, trips] = await Promise.all([
    getClientsForSelect(),
    getTripsForSelect(),
  ]);

  return (
    <div className="p-4 sm:p-6">
      <ReservationForm clients={clients} trips={trips} />
    </div>
  );
}
