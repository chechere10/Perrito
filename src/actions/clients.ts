"use server";

import prisma from "@/lib/prisma";
import { clientSchema, clientUpdateSchema, type ClientFormValues } from "@/lib/validations/client";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

export type ActionResult = {
  success: boolean;
  error?: string;
  data?: unknown;
};

export async function getClients(params?: {
  search?: string;
}) {
  const where: Record<string, unknown> = {};

  if (params?.search) {
    where.OR = [
      { fullName: { contains: params.search, mode: "insensitive" } },
      { document: { contains: params.search, mode: "insensitive" } },
      { phone: { contains: params.search, mode: "insensitive" } },
      { user: { email: { contains: params.search, mode: "insensitive" } } },
    ];
  }

  const clients = await prisma.client.findMany({
    where,
    include: {
      user: { select: { email: true, createdAt: true } },
      _count: { select: { reservations: true } },
      reservations: {
        select: {
          totalPaid: true,
          remainingBalance: true,
          paymentStatus: true,
        },
      },
    },
    orderBy: { fullName: "asc" },
  });

  return clients;
}

export async function getClientById(id: string) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, createdAt: true } },
      reservations: {
        include: {
          trip: true,
          payments: { orderBy: { paymentDate: "desc" } },
        },
        orderBy: { enrolledAt: "desc" },
      },
    },
  });

  return client;
}

export async function createClient(data: ClientFormValues): Promise<ActionResult> {
  try {
    const parsed = clientSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    // Verificar documento único
    const existingDoc = await prisma.client.findUnique({
      where: { document: parsed.data.document },
    });
    if (existingDoc) {
      return { success: false, error: "Ya existe un cliente con ese documento" };
    }

    // Auto-generate email & password (clients don't log in)
    const autoEmail = `cliente_${parsed.data.document.replace(/[^a-zA-Z0-9]/g, "")}@openviajes.internal`;
    const passwordHash = await bcrypt.hash("noLoginRequired", 12);

    // Check if auto-email already exists, append random suffix if so
    const existingEmail = await prisma.user.findUnique({ where: { email: autoEmail } });
    const finalEmail = existingEmail
      ? `cliente_${parsed.data.document.replace(/[^a-zA-Z0-9]/g, "")}_${Date.now()}@openviajes.internal`
      : autoEmail;

    const user = await prisma.user.create({
      data: {
        email: finalEmail,
        password: passwordHash,
        role: "CLIENT",
        client: {
          create: {
            fullName: parsed.data.fullName,
            document: parsed.data.document,
            phone: parsed.data.phone,
            address: parsed.data.address || null,
            notes: parsed.data.notes || null,
          },
        },
      },
      include: { client: true },
    });

    revalidatePath("/admin/clientes");
    return { success: true, data: { id: user.client!.id } };
  } catch (error) {
    console.error("Error creando cliente:", error);
    return { success: false, error: "Error al crear el cliente" };
  }
}

export async function updateClient(
  clientId: string,
  data: ClientFormValues
): Promise<ActionResult> {
  try {
    const parsed = clientUpdateSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
    });
    if (!client) {
      return { success: false, error: "Cliente no encontrado" };
    }

    // Verificar documento único (si cambió)
    if (parsed.data.document !== client.document) {
      const existingDoc = await prisma.client.findFirst({
        where: { document: parsed.data.document, id: { not: clientId } },
      });
      if (existingDoc) {
        return { success: false, error: "Ya existe un cliente con ese documento" };
      }
    }

    // Actualizar cliente
    await prisma.client.update({
      where: { id: clientId },
      data: {
        fullName: parsed.data.fullName,
        document: parsed.data.document,
        phone: parsed.data.phone,
        address: parsed.data.address || null,
        notes: parsed.data.notes || null,
      },
    });

    revalidatePath("/admin/clientes");
    revalidatePath(`/admin/clientes/${clientId}`);
    return { success: true };
  } catch (error) {
    console.error("Error actualizando cliente:", error);
    return { success: false, error: "Error al actualizar el cliente" };
  }
}

export async function deleteClient(clientId: string): Promise<ActionResult> {
  try {
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: {
        _count: { select: { reservations: true } },
      },
    });

    if (!client) {
      return { success: false, error: "Cliente no encontrado" };
    }

    // Verificar reservaciones activas
    const activeReservations = await prisma.reservation.count({
      where: {
        clientId,
        reservationStatus: { not: "CANCELLED" },
        paymentStatus: { not: "PAID" },
      },
    });

    if (activeReservations > 0) {
      return {
        success: false,
        error: `No se puede eliminar: tiene ${activeReservations} reservación(es) con saldo pendiente`,
      };
    }

    // Eliminar user (cascade borra client)
    await prisma.user.delete({ where: { id: client.userId } });

    revalidatePath("/admin/clientes");
    return { success: true };
  } catch (error) {
    console.error("Error eliminando cliente:", error);
    return { success: false, error: "Error al eliminar el cliente" };
  }
}
