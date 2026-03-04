"use client";

import { useState } from "react";
import Image from "next/image";
import { addTour, deleteTour, addTourImage, deleteTourImage } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Loader2, MapPin, ImagePlus, X, Calendar } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

interface TourImage {
  id: string;
  url: string;
  alt: string | null;
  order: number;
}

interface Tour {
  id: string;
  dayNumber: number;
  name: string;
  description: string | null;
  included: boolean;
  extraCost: number | null;
  images: TourImage[];
}

export function TourManager({ tripId, tours }: { tripId: string; tours: Tour[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [uploadingTour, setUploadingTour] = useState<string | null>(null);
  const [deletingImage, setDeletingImage] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [tourToDelete, setTourToDelete] = useState<Tour | null>(null);
  const [isIncluded, setIsIncluded] = useState(true);
  const [extraCost, setExtraCost] = useState(0);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const result = await addTour(tripId, {
      dayNumber: Number(form.get("dayNumber")) || 1,
      name: form.get("name") as string,
      description: (form.get("description") as string) || undefined,
      included: isIncluded,
      extraCost: !isIncluded ? extraCost : null,
    });

    setLoading(false);

    if (result.success) {
      toast.success("Tour agregado");
      setOpen(false);
      setIsIncluded(true);
      setExtraCost(0);
    } else {
      toast.error(result.error || "Error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!tourToDelete) return;
    setDeleting(tourToDelete.id);
    const result = await deleteTour(tourToDelete.id, tripId);
    setDeleting(null);
    setTourToDelete(null);

    if (result.success) {
      toast.success("Tour eliminado");
    } else {
      toast.error(result.error || "Error");
    }
  };

  const handleUploadImage = async (tourId: string, files: FileList) => {
    setUploadingTour(tourId);

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("tripId", tripId);

      try {
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();

        if (res.ok) {
          await addTourImage(tourId, tripId, data.url, file.name);
        } else {
          toast.error(data.error || "Error al subir imagen");
        }
      } catch {
        toast.error("Error de conexión al subir imagen");
      }
    }

    setUploadingTour(null);
    toast.success("Imagen(es) agregada(s)");
  };

  const handleDeleteImage = async (imageId: string) => {
    setDeletingImage(imageId);
    const result = await deleteTourImage(imageId, tripId);
    setDeletingImage(null);

    if (result.success) {
      toast.success("Imagen eliminada");
    } else {
      toast.error(result.error || "Error");
    }
  };

  // Sort tours by day
  const sortedTours = [...tours].sort((a, b) => a.dayNumber - b.dayNumber);

  return (
    <>
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">
            <MapPin className="mr-2 inline h-5 w-5 text-cyan-600" />
            Tours ({tours.length})
          </CardTitle>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1 h-4 w-4" />
                Agregar Tour
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Agregar Tour</DialogTitle>
                <DialogDescription>Define el tour para un día específico del viaje.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tour-day">Día #</Label>
                    <Input
                      id="tour-day"
                      name="dayNumber"
                      type="number"
                      min="1"
                      defaultValue="1"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tour-name">Nombre del tour *</Label>
                    <Input
                      id="tour-name"
                      name="name"
                      required
                      placeholder="Ej: Chichén Itzá"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tour-desc">Descripción</Label>
                  <Textarea
                    id="tour-desc"
                    name="description"
                    placeholder="Describe las actividades del tour..."
                    rows={3}
                  />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={isIncluded}
                        onCheckedChange={(c) => setIsIncluded(!!c)}
                      />
                      <span className="text-sm">Incluido en precio</span>
                    </label>
                  </div>
                  {!isIncluded && (
                    <div className="space-y-2">
                      <Label>Costo extra (COP)</Label>
                      <CurrencyInput
                        value={extraCost}
                        onChange={setExtraCost}
                        placeholder="0"
                      />
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Agregar Tour
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {sortedTours.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <MapPin className="mb-3 h-10 w-10 text-slate-200" />
              <p className="text-slate-400">No hay tours registrados</p>
              <p className="text-xs text-slate-300 mt-1">
                Agrega tours día por día para el viaje
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {sortedTours.map((tour) => (
                <div
                  key={tour.id}
                  className="rounded-lg border bg-white overflow-hidden"
                >
                  {/* Tour header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-cyan-200">
                        <Calendar className="mr-1 h-3 w-3" />
                        Día {tour.dayNumber}
                      </Badge>
                      <h4 className="font-semibold text-slate-900">{tour.name}</h4>
                      {tour.included ? (
                        <Badge variant="default" className="text-xs">Incluido</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          +{formatCurrency(tour.extraCost || 0)}
                        </Badge>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => setTourToDelete(tour)}
                      disabled={deleting === tour.id}
                    >
                      {deleting === tour.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Description */}
                    {tour.description && (
                      <p className="text-sm text-slate-600 whitespace-pre-line">
                        {tour.description}
                      </p>
                    )}

                    {/* Tour images */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                          Fotos del tour
                        </p>
                        <label className="cursor-pointer inline-flex">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.length) {
                                handleUploadImage(tour.id, e.target.files);
                                e.target.value = "";
                              }
                            }}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            disabled={uploadingTour === tour.id}
                            asChild
                          >
                            <span>
                              {uploadingTour === tour.id ? (
                                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                              ) : (
                                <ImagePlus className="mr-1 h-3 w-3" />
                              )}
                              Agregar fotos
                            </span>
                          </Button>
                        </label>
                      </div>

                      {tour.images.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                          {tour.images.map((img) => (
                            <div
                              key={img.id}
                              className="group relative aspect-square overflow-hidden rounded-md border bg-slate-100"
                            >
                              <Image
                                src={img.url}
                                alt={img.alt || "Tour"}
                                fill
                                className="object-cover cursor-pointer"
                                sizes="(max-width: 640px) 33vw, (max-width: 768px) 25vw, (max-width: 1024px) 20vw, 16vw"
                                quality={85}
                                onClick={() => setPreviewImage(img.url)}
                              />
                              <button
                                onClick={() => handleDeleteImage(img.id)}
                                disabled={deletingImage === img.id}
                                className="absolute right-1 top-1 rounded-full bg-red-500/80 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600"
                              >
                                {deletingImage === img.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <X className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-300 italic">
                          Sin fotos — agrega imágenes del lugar
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <AlertDialog open={!!tourToDelete} onOpenChange={(o) => !o && setTourToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar tour?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará &quot;{tourToDelete?.name}&quot; (Día {tourToDelete?.dayNumber})
              y todas sus fotos asociadas. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Image preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/40"
            onClick={() => setPreviewImage(null)}
          >
            <X className="h-6 w-6" />
          </button>
          <Image
            src={previewImage}
            alt="Vista previa"
            width={1200}
            height={800}
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
          />
        </div>
      )}
    </>
  );
}
