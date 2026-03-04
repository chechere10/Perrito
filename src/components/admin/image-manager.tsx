"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import { addTripImage, deleteTripImage, setCoverImage } from "@/actions/trip-images";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ImagePlus,
  Trash2,
  Star,
  Loader2,
  Upload,
  X,
  ImageIcon,
} from "lucide-react";
import { toast } from "sonner";

interface TripImage {
  id: string;
  url: string;
  alt: string | null;
  order: number;
}

interface ImageManagerProps {
  tripId: string;
  images: TripImage[];
  coverImage: string | null;
}

export function ImageManager({ tripId, images, coverImage }: ImageManagerProps) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [settingCover, setSettingCover] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<TripImage | null>(null);
  const [previewImage, setPreviewImage] = useState<TripImage | null>(null);

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      setUploading(true);
      let successCount = 0;

      for (const file of fileArray) {
        // Check MIME type or file extension (some mobile browsers send empty type for HEIC)
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        const validExts = ["jpg", "jpeg", "png", "webp", "avif", "heic", "heif"];
        if (!file.type.startsWith("image/") && !validExts.includes(ext)) {
          toast.error(`"${file.name}" no es una imagen válida`);
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          toast.error(`"${file.name}" excede los 5 MB`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("tripId", tripId);

        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });

          if (!res.ok) {
            const err = await res.json();
            toast.error(err.error || `Error subiendo "${file.name}"`);
            continue;
          }

          const { url } = await res.json();
          const result = await addTripImage(tripId, url, file.name.split(".")[0]);

          if (result.success) {
            successCount++;
          } else {
            toast.error(result.error || "Error guardando imagen");
          }
        } catch {
          toast.error(`Error subiendo "${file.name}"`);
        }
      }

      setUploading(false);

      if (successCount > 0) {
        toast.success(
          successCount === 1
            ? "Imagen subida correctamente"
            : `${successCount} imágenes subidas`
        );
      }
    },
    [tripId]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      uploadFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files) {
        uploadFiles(e.dataTransfer.files);
      }
    },
    [uploadFiles]
  );

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(confirmDelete.id);
    const result = await deleteTripImage(confirmDelete.id, tripId);
    setDeleting(null);
    setConfirmDelete(null);

    if (result.success) {
      toast.success("Imagen eliminada");
    } else {
      toast.error(result.error || "Error al eliminar");
    }
  };

  const handleSetCover = async (image: TripImage) => {
    setSettingCover(image.id);
    const result = await setCoverImage(tripId, image.url);
    setSettingCover(null);

    if (result.success) {
      toast.success("Imagen de portada actualizada");
    } else {
      toast.error(result.error || "Error al cambiar portada");
    }
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ImageIcon className="h-5 w-5 text-cyan-600" />
            Galería de Imágenes ({images.length})
          </CardTitle>
          <label className="cursor-pointer">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif"
              multiple
              className="hidden"
              onChange={handleFileInput}
              disabled={uploading}
            />
            <Button
              type="button"
              size="sm"
              disabled={uploading}
              asChild
            >
              <span>
                {uploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="mr-2 h-4 w-4" />
                )}
                Subir Imágenes
              </span>
            </Button>
          </label>
        </div>
      </CardHeader>
      <CardContent>
        {/* Drop zone when no images */}
        {images.length === 0 && !uploading && (
          <div
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 transition-colors ${
              dragOver
                ? "border-cyan-500 bg-cyan-50"
                : "border-slate-200 bg-slate-50"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <Upload className="mb-3 h-10 w-10 text-slate-400" />
            <p className="text-sm font-medium text-slate-600">
              Arrastra imágenes aquí o toca para seleccionar
            </p>
            <p className="mt-1 text-xs text-slate-400">
              JPG, PNG, WebP, AVIF o HEIC · Máx. 5 MB por imagen
            </p>
            <label className="mt-3 cursor-pointer">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif"
                multiple
                className="hidden"
                onChange={handleFileInput}
                disabled={uploading}
              />
              <span className="inline-flex items-center rounded-md bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700 transition-colors">
                <Upload className="mr-2 h-4 w-4" />
                Seleccionar Imágenes
              </span>
            </label>
          </div>
        )}

        {/* Image grid */}
        {images.length > 0 && (
          <div
            className={`relative ${dragOver ? "ring-2 ring-cyan-500 ring-offset-2 rounded-lg" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {images.map((image) => {
                const isCover = coverImage === image.url;

                return (
                  <div
                    key={image.id}
                    className="group relative aspect-square overflow-hidden rounded-lg border bg-slate-100"
                  >
                    <Image
                      src={image.url}
                      alt={image.alt || "Imagen del viaje"}
                      fill
                      className="object-cover cursor-pointer transition-transform group-hover:scale-105"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      onClick={() => setPreviewImage(image)}
                    />

                    {/* Cover badge */}
                    {isCover && (
                      <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-medium text-white shadow">
                        <Star className="h-3 w-3" fill="white" />
                        Portada
                      </div>
                    )}

                    {/* Overlay actions */}
                    <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex w-full items-center justify-between p-2">
                        {!isCover && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="h-7 text-xs"
                            disabled={settingCover === image.id}
                            onClick={() => handleSetCover(image)}
                          >
                            {settingCover === image.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <>
                                <Star className="mr-1 h-3 w-3" />
                                Portada
                              </>
                            )}
                          </Button>
                        )}
                        {isCover && <span />}
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="h-7 w-7 p-0"
                          onClick={() => setConfirmDelete(image)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Upload placeholder card */}
              <label
                className={`flex cursor-pointer flex-col items-center justify-center aspect-square rounded-lg border-2 border-dashed transition-colors ${
                  dragOver
                    ? "border-cyan-500 bg-cyan-50"
                    : "border-slate-200 hover:border-cyan-400 hover:bg-cyan-50/50"
                }`}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={handleFileInput}
                  disabled={uploading}
                />
                {uploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
                ) : (
                  <>
                    <ImagePlus className="mb-1 h-8 w-8 text-slate-400" />
                    <span className="text-xs text-slate-400">Agregar</span>
                  </>
                )}
              </label>
            </div>
          </div>
        )}

        {/* Uploading indicator */}
        {uploading && images.length === 0 && (
          <div className="flex items-center justify-center gap-2 py-8">
            <Loader2 className="h-5 w-5 animate-spin text-cyan-500" />
            <span className="text-sm text-slate-500">Subiendo imágenes...</span>
          </div>
        )}
      </CardContent>

      {/* Delete confirmation */}
      <Dialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar imagen?</DialogTitle>
            <DialogDescription>
              Esta acción eliminará la imagen permanentemente.
            </DialogDescription>
          </DialogHeader>
          {confirmDelete && (
            <div className="relative mx-auto aspect-video w-full max-w-sm overflow-hidden rounded-lg">
              <Image
                src={confirmDelete.url}
                alt={confirmDelete.alt || ""}
                fill
                className="object-cover"
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDelete(null)}
              disabled={!!deleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={!!deleting}
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image preview */}
      <Dialog
        open={!!previewImage}
        onOpenChange={(open) => !open && setPreviewImage(null)}
      >
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Vista previa</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="relative aspect-video w-full">
              <Image
                src={previewImage.url}
                alt={previewImage.alt || "Vista previa"}
                fill
                className="object-contain bg-black"
                sizes="(max-width: 1024px) 100vw, 80vw"
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/50 p-0 text-white hover:bg-black/70"
                onClick={() => setPreviewImage(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
