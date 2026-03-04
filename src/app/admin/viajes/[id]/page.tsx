import { getTripById } from "@/actions/trips";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  ArrowLeft,
  Pencil,
  MapPin,
  Calendar,
  Hotel,
  Users,
  Utensils,
  Star,
  DollarSign,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TourManager } from "@/components/admin/tour-manager";
import { ImageManager } from "@/components/admin/image-manager";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  OPEN: { label: "Abierto", variant: "default" },
  CLOSED: { label: "Cerrado", variant: "secondary" },
  IN_PROGRESS: { label: "En curso", variant: "outline" },
  FINISHED: { label: "Finalizado", variant: "secondary" },
  CANCELLED: { label: "Cancelado", variant: "destructive" },
};

const mealLabels: Record<string, string> = {
  BREAKFAST: "Desayuno",
  LUNCH: "Almuerzo",
  DINNER: "Cena",
  SNACK: "Refrigerio",
  DRINKS: "Bebidas",
};



interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TripDetailPage({ params }: PageProps) {
  const { id } = await params;
  const trip = await getTripById(id);

  if (!trip) notFound();

  const statusInfo = statusLabels[trip.status];
  const spotsLeft = trip.maxCapacity - trip._count.reservations;
  const totalIncome = trip.reservations.reduce(
    (sum, r) => sum + r.totalPaid,
    0
  );
  const toursCost = trip.tours.reduce(
    (sum, t) => sum + (t.extraCost || 0),
    0
  );
  const totalPriceWithTours = trip.pricePerPerson + toursCost;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/viajes">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{trip.name}</h1>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            </div>
            <p className="text-slate-500 text-sm">
              {trip.destination}, {trip.country} ·{" "}
              {trip.type === "NATIONAL" ? "Nacional" : "Internacional"}
            </p>
          </div>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href={`/admin/viajes/${trip.id}/editar`}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar Viaje
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info principal */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Detalles del Viaje</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-cyan-600" />
                <div>
                  <p className="text-xs text-slate-400">Salida</p>
                  <p className="text-sm font-medium">{formatDate(trip.departureDate)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-cyan-600" />
                <div>
                  <p className="text-xs text-slate-400">Regreso</p>
                  <p className="text-sm font-medium">{formatDate(trip.returnDate)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Hotel className="mt-0.5 h-4 w-4 text-cyan-600" />
                <div>
                  <p className="text-xs text-slate-400">Hotel</p>
                  <p className="text-sm font-medium">{trip.hotel}</p>
                  <p className="text-xs text-slate-400">{"★".repeat(trip.hotelStars)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Utensils className="mt-0.5 h-4 w-4 text-cyan-600" />
                <div>
                  <p className="text-xs text-slate-400">Comidas</p>
                  {trip.meals.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {trip.meals.map((m) => (
                        <Badge key={m} variant="secondary" className="text-xs">
                          {mealLabels[m] || m}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-medium">Sin comidas</p>
                  )}
                </div>
              </div>
            </div>

            {trip.description && (
              <>
                <Separator />
                <div>
                  <p className="mb-1 text-sm font-medium text-slate-700">Descripción</p>
                  <p className="text-sm text-slate-600 whitespace-pre-line">
                    {trip.description}
                  </p>
                </div>
              </>
            )}

            {trip.itinerary && (
              <>
                <Separator />
                <div>
                  <p className="mb-1 text-sm font-medium text-slate-700">Itinerario</p>
                  <p className="text-sm text-slate-600 whitespace-pre-line">
                    {trip.itinerary}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Stats laterales */}
        <div className="space-y-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm text-slate-500">Precio base</span>
                </div>
                <span className="font-bold text-lg">
                  {formatCurrency(trip.pricePerPerson)}
                </span>
              </div>
              {toursCost > 0 && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-orange-500" />
                      <span className="text-sm text-slate-500">Tours extra</span>
                    </div>
                    <span className="text-sm font-medium text-orange-600">
                      + {formatCurrency(toursCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-emerald-50 p-2 -mx-1">
                    <span className="text-sm font-semibold text-emerald-800">Total p/persona</span>
                    <span className="font-bold text-lg text-emerald-700">
                      {formatCurrency(totalPriceWithTours)}
                    </span>
                  </div>
                </>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-violet-600" />
                  <span className="text-sm text-slate-500">Ocupación</span>
                </div>
                <span className="font-medium">
                  {trip._count.reservations}/{trip.maxCapacity}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-cyan-500"
                  style={{
                    width: `${Math.min(100, (trip._count.reservations / trip.maxCapacity) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-xs text-slate-400">
                {spotsLeft > 0
                  ? `${spotsLeft} lugar(es) disponible(s)`
                  : "¡Cupo lleno!"}
              </p>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  <span className="text-sm text-slate-500">Recaudado</span>
                </div>
                <span className="font-bold text-emerald-600">
                  {formatCurrency(totalIncome)}
                </span>
              </div>
            </CardContent>
          </Card>

          {trip.enrollmentDeadline && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs text-slate-400">Fecha límite inscripción</p>
                <p className="text-sm font-medium">
                  {formatDate(trip.enrollmentDeadline)}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Galería de imágenes */}
      <div className="mt-6">
        <ImageManager
          tripId={trip.id}
          images={trip.images.map(img => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            order: img.order,
          }))}
          coverImage={trip.coverImage}
        />
      </div>

      {/* Tours */}
      <div className="mt-6">
        <TourManager tripId={trip.id} tours={trip.tours.map(t => ({
          id: t.id,
          dayNumber: t.dayNumber,
          name: t.name,
          description: t.description,
          included: t.included,
          extraCost: t.extraCost,
          images: t.images.map(img => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            order: img.order,
          })),
        }))} />
      </div>


    </div>
  );
}
