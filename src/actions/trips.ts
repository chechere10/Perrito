"use server";

import prisma from "@/lib/prisma";
import { tripSchema, type TripFormInput } from "@/lib/validations/trip";
import { revalidatePath } from "next/cache";

export type ActionResult = {
  success: boolean;
  error?: string;
  data?: unknown;
};

export async function getTrips(params?: {
  search?: string;
  status?: string;
  type?: string;
}) {
  const where: Record<string, unknown> = {};

  if (params?.status && params.status !== "ALL") {
    where.status = params.status;
  }
  if (params?.type && params.type !== "ALL") {
    where.type = params.type;
  }
  if (params?.search) {
    where.OR = [
      { name: { contains: params.search, mode: "insensitive" } },
      { destination: { contains: params.search, mode: "insensitive" } },
      { country: { contains: params.search, mode: "insensitive" } },
    ];
  }

  const trips = await prisma.trip.findMany({
    where,
    include: {
      _count: { select: { reservations: true, tours: true } },
      images: { orderBy: { order: "asc" }, take: 1 },
    },
    orderBy: { departureDate: "asc" },
  });

  // Convert Decimal fields to plain numbers for client serialization
  return trips.map((t) => ({
    ...t,
    pricePerPerson: Number(t.pricePerPerson),
  }));
}

export async function getTripById(id: string) {
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      tours: { orderBy: { dayNumber: "asc" }, include: { images: { orderBy: { order: "asc" } } } },
      images: { orderBy: { order: "asc" } },
      reservations: {
        include: {
          client: true,
          payments: true,
        },
      },
      _count: { select: { reservations: true } },
    },
  });

  if (!trip) return null;

  // Convert Decimal fields to plain numbers for client serialization
  return {
    ...trip,
    pricePerPerson: Number(trip.pricePerPerson),
    tours: trip.tours.map((t) => ({
      ...t,
      extraCost: t.extraCost ? Number(t.extraCost) : null,
    })),
    reservations: trip.reservations.map((r) => ({
      ...r,
      agreedPrice: Number(r.agreedPrice),
      totalPaid: Number(r.totalPaid),
      remainingBalance: Number(r.remainingBalance),
      payments: r.payments.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
    })),
  };
}

/** Ensure a date is set to noon UTC to prevent timezone-related day shifts */
function toNoonUTC(date: Date): Date {
  return new Date(Date.UTC(
    date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0
  ));
}

export async function createTrip(data: TripFormInput): Promise<ActionResult> {
  try {
    const parsed = tripSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    const trip = await prisma.trip.create({
      data: {
        name: parsed.data.name,
        destination: parsed.data.destination,
        country: parsed.data.country,
        type: parsed.data.type,
        departureDate: toNoonUTC(parsed.data.departureDate),
        returnDate: toNoonUTC(parsed.data.returnDate),
        hotel: parsed.data.hotel,
        hotelStars: parsed.data.hotelStars,
        meals: parsed.data.meals,
        includesTours: parsed.data.includesTours,
        pricePerPerson: parsed.data.pricePerPerson,
        maxCapacity: parsed.data.maxCapacity,
        status: parsed.data.status,
        description: parsed.data.description || null,
        itinerary: parsed.data.itinerary || null,
        enrollmentDeadline: parsed.data.enrollmentDeadline
          ? toNoonUTC(parsed.data.enrollmentDeadline)
          : null,
      },
    });

    revalidatePath("/admin/viajes");
    revalidatePath("/viajes");
    return { success: true, data: { id: trip.id } };
  } catch (error) {
    console.error("Error creando viaje:", error);
    return { success: false, error: "Error al crear el viaje" };
  }
}

export async function updateTrip(id: string, data: TripFormInput): Promise<ActionResult> {
  try {
    const parsed = tripSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    const trip = await prisma.trip.update({
      where: { id },
      data: {
        name: parsed.data.name,
        destination: parsed.data.destination,
        country: parsed.data.country,
        type: parsed.data.type,
        departureDate: toNoonUTC(parsed.data.departureDate),
        returnDate: toNoonUTC(parsed.data.returnDate),
        hotel: parsed.data.hotel,
        hotelStars: parsed.data.hotelStars,
        meals: parsed.data.meals,
        includesTours: parsed.data.includesTours,
        pricePerPerson: parsed.data.pricePerPerson,
        maxCapacity: parsed.data.maxCapacity,
        status: parsed.data.status,
        description: parsed.data.description || null,
        itinerary: parsed.data.itinerary || null,
        enrollmentDeadline: parsed.data.enrollmentDeadline
          ? toNoonUTC(parsed.data.enrollmentDeadline)
          : null,
      },
    });

    revalidatePath("/admin/viajes");
    revalidatePath(`/admin/viajes/${id}`);
    revalidatePath(`/admin/viajes/${id}/editar`);
    revalidatePath("/viajes");
    return { success: true, data: { id: trip.id } };
  } catch (error) {
    console.error("Error actualizando viaje:", error);
    return { success: false, error: "Error al actualizar el viaje" };
  }
}

export async function deleteTrip(id: string): Promise<ActionResult> {
  try {
    // Verificar si tiene reservaciones activas
    const reservations = await prisma.reservation.count({
      where: { tripId: id, reservationStatus: { not: "CANCELLED" } },
    });

    if (reservations > 0) {
      return {
        success: false,
        error: `No se puede eliminar: tiene ${reservations} reservación(es) activa(s)`,
      };
    }

    await prisma.trip.delete({ where: { id } });

    revalidatePath("/admin/viajes");
    revalidatePath("/viajes");
    return { success: true };
  } catch (error) {
    console.error("Error eliminando viaje:", error);
    return { success: false, error: "Error al eliminar el viaje" };
  }
}

// ─── Gestión de Tours ───
export async function addTour(
  tripId: string,
  data: { dayNumber: number; name: string; description?: string; included: boolean; extraCost?: number | null }
): Promise<ActionResult> {
  try {
    await prisma.tour.create({
      data: {
        tripId,
        dayNumber: data.dayNumber,
        name: data.name,
        description: data.description || null,
        included: data.included,
        extraCost: data.extraCost ?? null,
      },
    });

    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath(`/admin/viajes/${tripId}/editar`);
    return { success: true };
  } catch (error) {
    console.error("Error creando tour:", error);
    return { success: false, error: "Error al agregar tour" };
  }
}

export async function deleteTour(tourId: string, tripId: string): Promise<ActionResult> {
  try {
    // Delete tour images from filesystem
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: { images: true },
    });
    if (tour) {
      const fs = await import("fs/promises");
      const path = await import("path");
      for (const img of tour.images) {
        const filePath = path.join(process.cwd(), "public", img.url);
        try { await fs.unlink(filePath); } catch { /* ignore */ }
      }
    }
    await prisma.tour.delete({ where: { id: tourId } });
    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath(`/admin/viajes/${tripId}/editar`);
    return { success: true };
  } catch (error) {
    console.error("Error eliminando tour:", error);
    return { success: false, error: "Error al eliminar tour" };
  }
}

export async function updateTour(
  tourId: string,
  tripId: string,
  data: { dayNumber?: number; name?: string; description?: string; included?: boolean; extraCost?: number | null }
): Promise<ActionResult> {
  try {
    await prisma.tour.update({
      where: { id: tourId },
      data: {
        ...(data.dayNumber !== undefined && { dayNumber: data.dayNumber }),
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.included !== undefined && { included: data.included }),
        ...(data.extraCost !== undefined && { extraCost: data.extraCost }),
      },
    });
    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath(`/admin/viajes/${tripId}/editar`);
    return { success: true };
  } catch (error) {
    console.error("Error actualizando tour:", error);
    return { success: false, error: "Error al actualizar tour" };
  }
}

// ─── Tour Images ───
export async function addTourImage(
  tourId: string,
  tripId: string,
  url: string,
  alt?: string
): Promise<ActionResult> {
  try {
    const maxOrder = await prisma.tourImage.aggregate({
      where: { tourId },
      _max: { order: true },
    });
    await prisma.tourImage.create({
      data: {
        tourId,
        url,
        alt: alt || null,
        order: (maxOrder._max.order ?? -1) + 1,
      },
    });
    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath(`/admin/viajes/${tripId}/editar`);
    return { success: true };
  } catch (error) {
    console.error("Error agregando imagen de tour:", error);
    return { success: false, error: "Error al agregar imagen" };
  }
}

export async function deleteTourImage(
  imageId: string,
  tripId: string
): Promise<ActionResult> {
  try {
    const image = await prisma.tourImage.findUnique({ where: { id: imageId } });
    if (image) {
      await prisma.tourImage.delete({ where: { id: imageId } });
      // Delete file
      const fs = await import("fs/promises");
      const path = await import("path");
      const filePath = path.join(process.cwd(), "public", image.url);
      try { await fs.unlink(filePath); } catch { /* ignore */ }
    }
    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath(`/admin/viajes/${tripId}/editar`);
    return { success: true };
  } catch (error) {
    console.error("Error eliminando imagen de tour:", error);
    return { success: false, error: "Error al eliminar imagen" };
  }
}
