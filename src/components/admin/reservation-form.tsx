"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  reservationSchema,
  type ReservationFormValues,
} from "@/lib/validations/reservation";
import { createReservation } from "@/actions/reservations";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface ClientOption {
  id: string;
  fullName: string;
  document: string;
}

interface TripOption {
  id: string;
  name: string;
  destination: string;
  departureDate: Date;
  pricePerPerson: number;
  maxCapacity: number;
  availableSpots: number;
}

interface ReservationFormProps {
  clients: ClientOption[];
  trips: TripOption[];
}

export function ReservationForm({ clients, trips }: ReservationFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    setValue,
    handleSubmit,
    watch,
    register,
    formState: { errors },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      clientId: "",
      tripId: "",
      agreedPrice: 0,
      notes: "",
    },
  });

  const selectedTripId = watch("tripId");
  const selectedTrip = trips.find((t) => t.id === selectedTripId);
  const agreedPrice = watch("agreedPrice");

  const onSubmit = async (data: ReservationFormValues) => {
    setLoading(true);
    const result = await createReservation(data);
    setLoading(false);

    if (result.success) {
      toast.success("Reservación creada correctamente");
      const resId = (result.data as { id: string })?.id;
      router.push(resId ? `/admin/reservaciones/${resId}` : "/admin/reservaciones");
    } else {
      toast.error(result.error || "Error al crear la reservación");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/reservaciones">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Nueva Reservación</h1>
          <p className="text-muted-foreground">
            Inscribe un cliente en un viaje
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Selección de Cliente */}
        <Card>
          <CardHeader>
            <CardTitle>Cliente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label>Selecciona el cliente *</Label>
              <Select onValueChange={(v) => setValue("clientId", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Buscar cliente..." />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.fullName} — {c.document}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.clientId && (
                <p className="text-sm text-red-500">{errors.clientId.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Selección de Viaje */}
        <Card>
          <CardHeader>
            <CardTitle>Viaje</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Selecciona el viaje *</Label>
              <Select
                onValueChange={(v) => {
                  setValue("tripId", v);
                  const trip = trips.find((t) => t.id === v);
                  if (trip) {
                    setValue("agreedPrice", trip.pricePerPerson);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar viaje..." />
                </SelectTrigger>
                <SelectContent>
                  {trips.map((t) => (
                    <SelectItem key={t.id} value={t.id} disabled={t.availableSpots <= 0}>
                      {t.name} — {t.destination} ({formatDate(t.departureDate)})
                      {t.availableSpots <= 0 ? " [LLENO]" : ` [${t.availableSpots} cupos]`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.tripId && (
                <p className="text-sm text-red-500">{errors.tripId.message}</p>
              )}
            </div>

            {selectedTrip && (
              <div className="rounded-lg bg-slate-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Precio base por persona:</span>
                  <span className="font-mono font-semibold">{formatCurrency(selectedTrip.pricePerPerson)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Cupos disponibles:</span>
                  <Badge variant={selectedTrip.availableSpots > 3 ? "default" : "destructive"}>
                    {selectedTrip.availableSpots} de {selectedTrip.maxCapacity}
                  </Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Precio Acordado */}
        <Card>
          <CardHeader>
            <CardTitle>Precio y Notas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Precio Acordado *</Label>
                <CurrencyInput
                  value={agreedPrice}
                  onChange={(v) => setValue("agreedPrice", v)}
                />
                {errors.agreedPrice && (
                  <p className="text-sm text-red-500">{errors.agreedPrice.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Puedes ajustar el precio según acuerdo con el cliente
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notas (opcional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Observaciones de la reservación..."
                  rows={3}
                  {...register("notes")}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator />

        <div className="flex justify-end gap-4">
          <Link href="/admin/reservaciones">
            <Button variant="outline" type="button">
              Cancelar
            </Button>
          </Link>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Crear Reservación
          </Button>
        </div>
      </form>
    </div>
  );
}
