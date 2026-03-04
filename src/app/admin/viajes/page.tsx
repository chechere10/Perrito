import { getTrips } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Calendar, Users, MapPin, Plane, DollarSign } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TripFilters } from "@/components/admin/trip-filters";
import { DeleteTripButton } from "@/components/admin/delete-trip-button";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  OPEN: { label: "Abierto", variant: "default" },
  CLOSED: { label: "Cerrado", variant: "secondary" },
  IN_PROGRESS: { label: "En curso", variant: "outline" },
  FINISHED: { label: "Finalizado", variant: "secondary" },
  CANCELLED: { label: "Cancelado", variant: "destructive" },
};

const typeLabels: Record<string, string> = {
  NATIONAL: "Nacional",
  INTERNATIONAL: "Internacional",
};

interface PageProps {
  searchParams: Promise<{ search?: string; status?: string; type?: string }>;
}

export default async function AdminViajesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const trips = await getTrips({
    search: params.search,
    status: params.status,
    type: params.type,
  });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Gestión de Viajes</h1>
          <p className="text-slate-500 text-sm">
            {trips.length} viaje{trips.length !== 1 ? "s" : ""} encontrado{trips.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/viajes/nuevo">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Viaje
          </Link>
        </Button>
      </div>

      <TripFilters />

      {trips.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white py-20">
          <Plane className="mb-3 h-10 w-10 text-slate-300" />
          <p className="text-lg font-medium text-slate-400">No se encontraron viajes</p>
          <p className="text-sm text-slate-300">Intenta ajustar los filtros o crea un nuevo viaje</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {trips.map((trip) => {
            const statusInfo = statusLabels[trip.status] || { label: trip.status, variant: "outline" as const };
            const spotsLeft = trip.maxCapacity - trip._count.reservations;
            const thumb = trip.coverImage || trip.images[0]?.url;

            return (
              <div
                key={trip.id}
                className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/60 transition-all hover:shadow-md hover:ring-slate-300"
              >
                {/* Cover image */}
                <Link href={`/admin/viajes/${trip.id}`} className="block">
                  <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-cyan-50 to-blue-100">
                    {thumb ? (
                      <Image
                        src={thumb}
                        alt={trip.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Plane className="h-12 w-12 text-cyan-300" />
                      </div>
                    )}
                    {/* Badges overlay */}
                    <div className="absolute left-3 top-3 flex gap-2">
                      <Badge variant={statusInfo.variant} className="shadow-sm">
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="secondary" className="bg-white/90 text-slate-700 shadow-sm">
                        {typeLabels[trip.type]}
                      </Badge>
                    </div>
                    {/* Price overlay */}
                    <div className="absolute bottom-3 right-3">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-black/60 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
                        <DollarSign className="h-3.5 w-3.5" />
                        {formatCurrency(trip.pricePerPerson)}
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Card body */}
                <div className="p-4">
                  <Link href={`/admin/viajes/${trip.id}`} className="block">
                    <h3 className="text-lg font-semibold text-slate-900 group-hover:text-cyan-700 transition-colors">
                      {trip.name}
                    </h3>
                  </Link>

                  <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{trip.destination}, {trip.country}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{formatDate(trip.departureDate)}</span>
                    </div>
                    <span className="text-slate-300">→</span>
                    <span className="text-sm">{formatDate(trip.returnDate)}</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <span className={`text-sm font-medium ${spotsLeft <= 3 ? "text-red-600" : "text-slate-600"}`}>
                        {trip._count.reservations}/{trip.maxCapacity}
                      </span>
                      <span className="text-xs text-slate-400">
                        {spotsLeft > 0 ? `(${spotsLeft} disp.)` : "¡Lleno!"}
                      </span>
                    </div>
                    {trip._count.tours > 0 && (
                      <span className="text-xs text-slate-400">
                        {trip._count.tours} tour{trip._count.tours !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                    <Button variant="outline" size="sm" className="flex-1" asChild>
                      <Link href={`/admin/viajes/${trip.id}`}>
                        Ver detalle
                      </Link>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/admin/viajes/${trip.id}/editar`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <DeleteTripButton tripId={trip.id} tripName={trip.name} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
