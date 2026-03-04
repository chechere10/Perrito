import Image from "next/image";
import Link from "next/link";
import { Plane, Calendar, MapPin, Hotel, Users, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import prisma from "@/lib/prisma";
import { formatDate, formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const mealLabels: Record<string, string> = {
  BREAKFAST: "Desayuno",
  LUNCH: "Almuerzo",
  DINNER: "Cena",
  SNACK: "Refrigerio",
  DRINKS: "Bebidas",
};

export default async function ViajesPage() {
  const trips = await prisma.trip.findMany({
    where: { status: "OPEN" },
    include: {
      _count: { select: { reservations: true, tours: true } },
      images: { orderBy: { order: "asc" }, take: 1 },
    },
    orderBy: { departureDate: "asc" },
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/logo.jpeg"
              alt="OPEN Viajes"
              width={40}
              height={40}
              className="rounded-full"
            />
            <span className="text-xl font-bold tracking-tight text-slate-900">
              OPEN <span className="text-cyan-600">Viajes</span>
            </span>
          </Link>
          <Button asChild size="sm">
            <Link href="/login">Iniciar Sesión</Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold text-slate-900 md:text-4xl">
            Viajes Disponibles
          </h1>
          <p className="text-lg text-slate-500">
            Explora nuestros próximos destinos y reserva tu lugar
          </p>
        </div>

        {trips.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Plane className="mb-4 h-16 w-16 text-slate-300" />
            <h2 className="mb-2 text-xl font-semibold text-slate-700">
              No hay viajes disponibles
            </h2>
            <p className="text-slate-500">
              Pronto agregaremos nuevos destinos. ¡Vuelve pronto!
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => {
              const spotsLeft = trip.maxCapacity - trip._count.reservations;
              const cardImage = trip.coverImage || trip.images[0]?.url;

              return (
                <Card
                  key={trip.id}
                  className="overflow-hidden border-0 shadow-md hover:shadow-xl transition-all duration-300"
                >
                  {/* Card Image */}
                  <div className="relative h-48 bg-gradient-to-br from-cyan-500 to-blue-600">
                    {cardImage ? (
                      <Image
                        src={cardImage}
                        alt={trip.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Plane className="h-16 w-16 text-white/40" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge
                        variant={
                          trip.type === "INTERNATIONAL"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {trip.type === "INTERNATIONAL"
                          ? "Internacional"
                          : "Nacional"}
                      </Badge>
                      {trip.includesTours && (
                        <Badge className="bg-amber-500 hover:bg-amber-600">
                          Con Tours
                        </Badge>
                      )}
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <span className="rounded-full bg-white/90 px-3 py-1 text-lg font-bold text-slate-900">
                        {formatCurrency(trip.pricePerPerson)}
                      </span>
                    </div>
                  </div>

                  <CardContent className="p-5">
                    <h3 className="mb-2 text-lg font-bold text-slate-900">
                      {trip.name}
                    </h3>

                    <div className="mb-3 space-y-1.5 text-sm text-slate-500">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-cyan-500" />
                        {trip.destination}, {trip.country}
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-cyan-500" />
                        {formatDate(trip.departureDate)} —{" "}
                        {formatDate(trip.returnDate)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Hotel className="h-4 w-4 text-cyan-500" />
                        {trip.hotel} {"⭐".repeat(trip.hotelStars)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Utensils className="h-4 w-4 text-cyan-500" />
                        {trip.meals.length > 0
                          ? trip.meals.map((m) => mealLabels[m] || m).join(", ")
                          : "Sin comidas"}
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-cyan-500" />
                        <span
                          className={
                            spotsLeft <= 5 ? "font-medium text-red-500" : ""
                          }
                        >
                          {spotsLeft > 0
                            ? `${spotsLeft} cupos disponibles`
                            : "¡Cupo agotado!"}
                        </span>
                      </div>
                    </div>

                    {trip.description && (
                      <p className="line-clamp-2 text-sm text-slate-600">
                        {trip.description}
                      </p>
                    )}
                  </CardContent>

                  <CardFooter className="border-t p-4">
                    <Button className="w-full" asChild>
                      <Link href={`/viajes/${trip.id}`}>Ver Detalles</Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t bg-white py-6">
        <div className="mx-auto flex max-w-7xl items-center justify-center px-4">
          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} OPEN — Nacional · Internacional ·
            Máximo Entretenimiento
          </p>
        </div>
      </footer>
    </div>
  );
}
