"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { unlink } from "fs/promises";
import path from "path";

export type ImageActionResult = {
  success: boolean;
  error?: string;
  data?: unknown;
};

export async function addTripImage(
  tripId: string,
  url: string,
  alt?: string
): Promise<ImageActionResult> {
  try {
    // Get the highest order
    const maxOrder = await prisma.tripImage.findFirst({
      where: { tripId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const image = await prisma.tripImage.create({
      data: {
        tripId,
        url,
        alt: alt || null,
        order: (maxOrder?.order ?? -1) + 1,
      },
    });

    // If this is the first image, set it as cover
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: { coverImage: true },
    });

    if (!trip?.coverImage) {
      await prisma.trip.update({
        where: { id: tripId },
        data: { coverImage: url },
      });
    }

    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath("/admin/viajes");
    revalidatePath("/viajes");
    return { success: true, data: image };
  } catch (error) {
    console.error("Error adding trip image:", error);
    return { success: false, error: "Error al guardar la imagen" };
  }
}

export async function deleteTripImage(
  imageId: string,
  tripId: string
): Promise<ImageActionResult> {
  try {
    const image = await prisma.tripImage.findUnique({
      where: { id: imageId },
    });

    if (!image) {
      return { success: false, error: "Imagen no encontrada" };
    }

    // Delete from DB
    await prisma.tripImage.delete({ where: { id: imageId } });

    // Delete physical file
    if (image.url.startsWith("/uploads/")) {
      const filePath = path.join(process.cwd(), "public", image.url);
      try {
        await unlink(filePath);
      } catch {
        // File may already be deleted
      }
    }

    // If this was the cover, pick the next available image
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: { coverImage: true },
    });

    if (trip?.coverImage === image.url) {
      const nextImage = await prisma.tripImage.findFirst({
        where: { tripId },
        orderBy: { order: "asc" },
      });
      await prisma.trip.update({
        where: { id: tripId },
        data: { coverImage: nextImage?.url || null },
      });
    }

    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath("/admin/viajes");
    revalidatePath("/viajes");
    return { success: true };
  } catch (error) {
    console.error("Error deleting trip image:", error);
    return { success: false, error: "Error al eliminar la imagen" };
  }
}

export async function setCoverImage(
  tripId: string,
  imageUrl: string
): Promise<ImageActionResult> {
  try {
    await prisma.trip.update({
      where: { id: tripId },
      data: { coverImage: imageUrl },
    });

    revalidatePath(`/admin/viajes/${tripId}`);
    revalidatePath("/admin/viajes");
    revalidatePath("/viajes");
    return { success: true };
  } catch (error) {
    console.error("Error setting cover image:", error);
    return { success: false, error: "Error al establecer portada" };
  }
}

export async function reorderTripImages(
  tripId: string,
  imageIds: string[]
): Promise<ImageActionResult> {
  try {
    await Promise.all(
      imageIds.map((id, index) =>
        prisma.tripImage.update({
          where: { id },
          data: { order: index },
        })
      )
    );

    revalidatePath(`/admin/viajes/${tripId}`);
    return { success: true };
  } catch (error) {
    console.error("Error reordering images:", error);
    return { success: false, error: "Error al reordenar imágenes" };
  }
}
