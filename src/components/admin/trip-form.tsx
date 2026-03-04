"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { tripSchema, type TripFormValues, type TripFormInput, MEAL_OPTIONS } from "@/lib/validations/trip";
import { createTrip, updateTrip } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Loader2, Save, ArrowLeft, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { TourManager } from "@/components/admin/tour-manager";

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

interface TripFormProps {
  trip?: {
    id: string;
    name: string;
    destination: string;
    country: string;
    type: string;
    departureDate: Date;
    returnDate: Date;
    hotel: string;
    hotelStars: number;
    meals: string[];
    includesTours: boolean;
    pricePerPerson: number;
    maxCapacity: number;
    status: string;
    description: string | null;
    itinerary: string | null;
    enrollmentDeadline: Date | null;
    tours?: Tour[];
  };
}

function toDateInput(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  // Use UTC parts to avoid timezone shift (e.g. UTC midnight → previous day in UTC-5)
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function TripForm({ trip }: TripFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const isEditing = !!trip;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<TripFormInput>({
    resolver: zodResolver(tripSchema),
    defaultValues: trip
      ? {
          name: trip.name,
          destination: trip.destination,
          country: trip.country,
          type: trip.type as TripFormInput["type"],
          departureDate: new Date(trip.departureDate),
          returnDate: new Date(trip.returnDate),
          hotel: trip.hotel,
          hotelStars: trip.hotelStars,
          meals: trip.meals || [],
          includesTours: trip.includesTours,
          pricePerPerson: Number(trip.pricePerPerson),
          maxCapacity: trip.maxCapacity,
          status: trip.status as TripFormInput["status"],
          description: trip.description || "",
          itinerary: trip.itinerary || "",
          enrollmentDeadline: trip.enrollmentDeadline
            ? new Date(trip.enrollmentDeadline)
            : null,
        }
      : {
          type: "NATIONAL",
          hotelStars: 3,
          meals: [],
          includesTours: false,
          status: "OPEN",
          maxCapacity: 20,
        },
  });

  const onSubmit = async (data: TripFormInput) => {
    setLoading(true);
    const result = isEditing
      ? await updateTrip(trip.id, data)
      : await createTrip(data);
    setLoading(false);

    if (result.success) {
      toast.success(isEditing ? "Viaje actualizado" : "Viaje creado exitosamente");
      router.push("/admin/viajes");
    } else {
      toast.error(result.error || "Error al guardar");
    }
  };

  const watchType = watch("type");

  return (
    <div className="space-y-6">
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/viajes">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {isEditing ? "Editar Viaje" : "Nuevo Viaje"}
            </h1>
            <p className="text-slate-500 text-sm">
              {isEditing
                ? `Editando: ${trip.name}`
                : "Completa los datos para crear un nuevo viaje"}
            </p>
          </div>
        </div>
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {isEditing ? "Guardar Cambios" : "Crear Viaje"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Información General */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Información General</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre del viaje *</Label>
              <Input id="name" {...register("name")} placeholder="Ej: Cancún All Inclusive 2026" />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="destination">Destino *</Label>
                <Input id="destination" {...register("destination")} placeholder="Ej: Cancún" />
                {errors.destination && (
                  <p className="text-sm text-red-500">{errors.destination.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">País *</Label>
                <Input id="country" {...register("country")} placeholder="Ej: México" />
                {errors.country && (
                  <p className="text-sm text-red-500">{errors.country.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo de viaje *</Label>
                <Select
                  value={watchType}
                  onValueChange={(val) => setValue("type", val as TripFormValues["type"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NATIONAL">Nacional</SelectItem>
                    <SelectItem value="INTERNATIONAL">Internacional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Estado *</Label>
                <Select
                  value={watch("status")}
                  onValueChange={(val) => setValue("status", val as TripFormValues["status"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Abierto</SelectItem>
                    <SelectItem value="CLOSED">Cerrado</SelectItem>
                    <SelectItem value="IN_PROGRESS">En curso</SelectItem>
                    <SelectItem value="FINISHED">Finalizado</SelectItem>
                    <SelectItem value="CANCELLED">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pricePerPerson">Precio por persona (COP) *</Label>
                <Controller
                  name="pricePerPerson"
                  control={control}
                  render={({ field }) => (
                    <CurrencyInput
                      id="pricePerPerson"
                      value={Number(field.value) || 0}
                      onChange={field.onChange}
                      placeholder="0"
                    />
                  )}
                />
                {errors.pricePerPerson && (
                  <p className="text-sm text-red-500">{errors.pricePerPerson.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxCapacity">Cupo máximo *</Label>
                <Input
                  id="maxCapacity"
                  type="number"
                  min="1"
                  {...register("maxCapacity")}
                />
                {errors.maxCapacity && (
                  <p className="text-sm text-red-500">{errors.maxCapacity.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fechas y Hotel */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Fechas y Hospedaje</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="departureDate">Fecha de salida *</Label>
                <Input
                  id="departureDate"
                  type="date"
                  defaultValue={toDateInput(trip?.departureDate)}
                  {...register("departureDate")}
                />
                {errors.departureDate && (
                  <p className="text-sm text-red-500">{errors.departureDate.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="returnDate">Fecha de regreso *</Label>
                <Input
                  id="returnDate"
                  type="date"
                  defaultValue={toDateInput(trip?.returnDate)}
                  {...register("returnDate")}
                />
                {errors.returnDate && (
                  <p className="text-sm text-red-500">{errors.returnDate.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="enrollmentDeadline">Fecha límite de inscripción</Label>
              <Input
                id="enrollmentDeadline"
                type="date"
                defaultValue={toDateInput(trip?.enrollmentDeadline)}
                {...register("enrollmentDeadline")}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="hotel">Hotel *</Label>
              <Input id="hotel" {...register("hotel")} placeholder="Ej: Grand Oasis" />
              {errors.hotel && (
                <p className="text-sm text-red-500">{errors.hotel.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="hotelStars">Estrellas *</Label>
                <Select
                  value={String(watch("hotelStars") || 3)}
                  onValueChange={(val) => setValue("hotelStars", parseInt(val))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {"★".repeat(n)} ({n})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Comidas incluidas</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {MEAL_OPTIONS.map((meal) => {
                    const currentMeals = (watch("meals") as string[]) || [];
                    const isChecked = currentMeals.includes(meal.value);
                    return (
                      <label
                        key={meal.value}
                        className="flex items-center gap-2 rounded-md border px-3 py-2 cursor-pointer hover:bg-accent transition-colors has-[:checked]:border-cyan-500 has-[:checked]:bg-cyan-50"
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const updated = checked
                              ? [...currentMeals, meal.value]
                              : currentMeals.filter((m: string) => m !== meal.value);
                            setValue("meals", updated);
                          }}
                        />
                        <span className="text-sm">{meal.label}</span>
                      </label>
                    );
                  })}
                </div>
                {(watch("meals") as string[])?.length === 0 && (
                  <p className="text-xs text-slate-400">Sin comidas incluidas</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="includesTours"
                checked={!!watch("includesTours")}
                onCheckedChange={(checked) => setValue("includesTours", !!checked)}
              />
              <Label htmlFor="includesTours" className="cursor-pointer">
                Incluye tours
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Descripción */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Descripción e Itinerario</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Descripción del viaje</Label>
              <Textarea
                id="description"
                {...register("description")}
                placeholder="Describe el viaje con detalle..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itinerary">Itinerario (día a día)</Label>
              <Textarea
                id="itinerary"
                {...register("itinerary")}
                placeholder="Día 1: Llegada y check-in&#10;Día 2: Tour a..."
                rows={5}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </form>

        {/* Tours section — only when "Incluye tours" is checked */}
        {!!watch("includesTours") && (
          <div>
            {isEditing ? (
              <TourManager tripId={trip.id} tours={trip.tours ?? []} />
            ) : (
              <Card className="border-0 shadow-sm">
                <CardContent className="flex flex-col items-center py-12 text-center">
                  <MapPin className="mb-3 h-10 w-10 text-slate-200" />
                  <p className="text-slate-500 font-medium">Los tours se agregan después de crear el viaje</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Primero guarda el viaje, luego podrás agregar tours con fotos desde la edición.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
    </div>
  );
}
