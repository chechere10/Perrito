import { z } from "zod/v4";

export const reservationSchema = z.object({
  clientId: z.string().min(1, "Selecciona un cliente"),
  tripId: z.string().min(1, "Selecciona un viaje"),
  agreedPrice: z.number().min(1, "El precio debe ser mayor a 0"),
  notes: z.string().default(""),
});

export type ReservationFormValues = z.input<typeof reservationSchema>;

export const paymentSchema = z.object({
  reservationId: z.string().min(1, "Reservación requerida"),
  amount: z.number().min(1, "El monto debe ser mayor a 0"),
  method: z.enum(["CASH", "TRANSFER", "CARD_ONLINE", "OTHER"]),
  notes: z.string().default(""),
});

export type PaymentFormValues = z.input<typeof paymentSchema>;
