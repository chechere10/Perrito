"use server";

import prisma from "@/lib/prisma";
import {
  reservationSchema,
  paymentSchema,
  type ReservationFormValues,
  type PaymentFormValues,
} from "@/lib/validations/reservation";
import { revalidatePath } from "next/cache";

export type ActionResult = {
  success: boolean;
  error?: string;
  data?: unknown;
};

// ─── RESERVACIONES ─────────────────────────────────

export async function getReservations(params?: {
  search?: string;
  paymentStatus?: string;
  reservationStatus?: string;
}) {
  const where: Record<string, unknown> = {};

  if (params?.paymentStatus && params.paymentStatus !== "ALL") {
    where.paymentStatus = params.paymentStatus;
  }
  if (params?.reservationStatus && params.reservationStatus !== "ALL") {
    where.reservationStatus = params.reservationStatus;
  }
  if (params?.search) {
    where.OR = [
      { client: { fullName: { contains: params.search, mode: "insensitive" } } },
      { client: { document: { contains: params.search, mode: "insensitive" } } },
      { trip: { name: { contains: params.search, mode: "insensitive" } } },
      { trip: { destination: { contains: params.search, mode: "insensitive" } } },
    ];
  }

  const reservations = await prisma.reservation.findMany({
    where,
    include: {
      client: { select: { id: true, fullName: true, document: true, phone: true } },
      trip: { select: { id: true, name: true, destination: true, departureDate: true, status: true } },
      _count: { select: { payments: true } },
    },
    orderBy: { enrolledAt: "desc" },
  });

  return reservations.map((r) => ({
    ...r,
    agreedPrice: Number(r.agreedPrice),
    totalPaid: Number(r.totalPaid),
    remainingBalance: Number(r.remainingBalance),
  }));
}

export async function getReservationById(id: string) {
  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, fullName: true, document: true, phone: true, address: true } },
      trip: {
        select: {
          id: true,
          name: true,
          destination: true,
          departureDate: true,
          returnDate: true,
          status: true,
          pricePerPerson: true,
        },
      },
      payments: {
        orderBy: { paymentDate: "desc" },
        include: {
          registeredBy: { select: { fullName: true } },
        },
      },
    },
  });

  if (!reservation) return null;

  return {
    ...reservation,
    agreedPrice: Number(reservation.agreedPrice),
    totalPaid: Number(reservation.totalPaid),
    remainingBalance: Number(reservation.remainingBalance),
    trip: {
      ...reservation.trip,
      pricePerPerson: Number(reservation.trip.pricePerPerson),
    },
    payments: reservation.payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
  };
}

export async function createReservation(data: ReservationFormValues): Promise<ActionResult> {
  try {
    const parsed = reservationSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    // Check if reservation already exists for this client + trip
    const existing = await prisma.reservation.findUnique({
      where: {
        clientId_tripId: {
          clientId: parsed.data.clientId,
          tripId: parsed.data.tripId,
        },
      },
    });
    if (existing) {
      return { success: false, error: "Este cliente ya tiene una reservación para este viaje" };
    }

    // Check trip capacity
    const trip = await prisma.trip.findUnique({
      where: { id: parsed.data.tripId },
      include: { _count: { select: { reservations: true } } },
    });
    if (!trip) {
      return { success: false, error: "Viaje no encontrado" };
    }
    if (trip._count.reservations >= trip.maxCapacity) {
      return { success: false, error: "El viaje ya alcanzó su capacidad máxima" };
    }

    const reservation = await prisma.reservation.create({
      data: {
        clientId: parsed.data.clientId,
        tripId: parsed.data.tripId,
        agreedPrice: parsed.data.agreedPrice,
        totalPaid: 0,
        remainingBalance: parsed.data.agreedPrice,
        paymentStatus: "PENDING",
        reservationStatus: "CONFIRMED",
        notes: parsed.data.notes || null,
      },
    });

    revalidatePath("/admin/reservaciones");
    revalidatePath(`/admin/viajes/${parsed.data.tripId}`);
    revalidatePath(`/admin/clientes/${parsed.data.clientId}`);
    return { success: true, data: { id: reservation.id } };
  } catch (error) {
    console.error("Error creando reservación:", error);
    return { success: false, error: "Error al crear la reservación" };
  }
}

export async function registerPayment(data: PaymentFormValues): Promise<ActionResult> {
  try {
    const parsed = paymentSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    const reservation = await prisma.reservation.findUnique({
      where: { id: parsed.data.reservationId },
    });
    if (!reservation) {
      return { success: false, error: "Reservación no encontrada" };
    }

    const currentBalance = Number(reservation.remainingBalance);
    if (parsed.data.amount > currentBalance) {
      return {
        success: false,
        error: `El monto excede el saldo pendiente (${currentBalance.toLocaleString("es-CO")})`,
      };
    }

    const newTotalPaid = Number(reservation.totalPaid) + parsed.data.amount;
    const newRemainingBalance = Number(reservation.agreedPrice) - newTotalPaid;
    const newPaymentStatus = newRemainingBalance <= 0 ? "PAID" : "PARTIAL";

    // Auto-generate unique reference: PAG-YYYYMMDD-HHMMSS-XXXX
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    const autoReference = `PAG-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}-${rand}`;

    await prisma.$transaction([
      prisma.payment.create({
        data: {
          reservationId: parsed.data.reservationId,
          amount: parsed.data.amount,
          method: parsed.data.method,
          reference: autoReference,
          verification: "VERIFIED",
          notes: parsed.data.notes || null,
        },
      }),
      prisma.reservation.update({
        where: { id: parsed.data.reservationId },
        data: {
          totalPaid: newTotalPaid,
          remainingBalance: newRemainingBalance,
          paymentStatus: newPaymentStatus,
        },
      }),
    ]);

    revalidatePath("/admin/reservaciones");
    revalidatePath(`/admin/reservaciones/${parsed.data.reservationId}`);
    revalidatePath(`/admin/viajes/${reservation.tripId}`);
    revalidatePath(`/admin/clientes/${reservation.clientId}`);
    revalidatePath("/admin/pagos");
    return { success: true };
  } catch (error) {
    console.error("Error registrando pago:", error);
    return { success: false, error: "Error al registrar el pago" };
  }
}

export async function cancelReservation(reservationId: string): Promise<ActionResult> {
  try {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });
    if (!reservation) {
      return { success: false, error: "Reservación no encontrada" };
    }

    await prisma.reservation.update({
      where: { id: reservationId },
      data: { reservationStatus: "CANCELLED" },
    });

    revalidatePath("/admin/reservaciones");
    revalidatePath(`/admin/reservaciones/${reservationId}`);
    revalidatePath(`/admin/viajes/${reservation.tripId}`);
    revalidatePath(`/admin/clientes/${reservation.clientId}`);
    return { success: true };
  } catch (error) {
    console.error("Error cancelando reservación:", error);
    return { success: false, error: "Error al cancelar la reservación" };
  }
}

// ─── PAGOS ─────────────────────────────────────────

export async function getPayments(params?: {
  search?: string;
  method?: string;
}) {
  const where: Record<string, unknown> = {};

  if (params?.method && params.method !== "ALL") {
    where.method = params.method;
  }
  if (params?.search) {
    where.OR = [
      { reservation: { client: { fullName: { contains: params.search, mode: "insensitive" } } } },
      { reservation: { trip: { name: { contains: params.search, mode: "insensitive" } } } },
      { reference: { contains: params.search, mode: "insensitive" } },
    ];
  }

  const payments = await prisma.payment.findMany({
    where,
    include: {
      reservation: {
        include: {
          client: { select: { fullName: true, document: true } },
          trip: { select: { name: true, destination: true } },
        },
      },
    },
    orderBy: { paymentDate: "desc" },
  });

  return payments.map((p) => ({
    ...p,
    amount: Number(p.amount),
  }));
}

// Helper to get data for dropdowns
export async function getClientsForSelect() {
  const clients = await prisma.client.findMany({
    select: { id: true, fullName: true, document: true },
    orderBy: { fullName: "asc" },
  });
  return clients;
}

export async function getTripsForSelect() {
  const trips = await prisma.trip.findMany({
    where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    select: {
      id: true,
      name: true,
      destination: true,
      departureDate: true,
      pricePerPerson: true,
      maxCapacity: true,
      _count: { select: { reservations: true } },
    },
    orderBy: { departureDate: "asc" },
  });
  return trips.map((t) => ({
    ...t,
    pricePerPerson: Number(t.pricePerPerson),
    availableSpots: t.maxCapacity - t._count.reservations,
  }));
}
