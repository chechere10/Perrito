import { z } from "zod/v4";

export const MEAL_OPTIONS = [
  { value: "BREAKFAST", label: "Desayuno" },
  { value: "LUNCH", label: "Almuerzo" },
  { value: "DINNER", label: "Cena" },
  { value: "SNACK", label: "Refrigerio" },
  { value: "DRINKS", label: "Bebidas" },
] as const;

export type MealOption = (typeof MEAL_OPTIONS)[number]["value"];

export const tripSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  destination: z.string().min(2, "El destino es requerido"),
  country: z.string().min(2, "El país es requerido"),
  type: z.enum(["NATIONAL", "INTERNATIONAL"]),
  departureDate: z.coerce.date({ error: "Fecha de salida requerida" }),
  returnDate: z.coerce.date({ error: "Fecha de regreso requerida" }),
  hotel: z.string().min(2, "El hotel es requerido"),
  hotelStars: z.coerce.number().int().min(1).max(5),
  meals: z.array(z.string()).default([]),
  includesTours: z.coerce.boolean().default(false),
  pricePerPerson: z.coerce.number().positive("El precio debe ser mayor a 0"),
  maxCapacity: z.coerce.number().int().min(1, "Capacidad mínima: 1"),
  status: z.enum(["OPEN", "CLOSED", "IN_PROGRESS", "FINISHED", "CANCELLED"]).default("OPEN"),
  description: z.string().optional().default(""),
  itinerary: z.string().optional().default(""),
  enrollmentDeadline: z.coerce.date().optional().nullable(),
}).refine((data) => data.returnDate > data.departureDate, {
  message: "La fecha de regreso debe ser posterior a la de salida",
  path: ["returnDate"],
});

export type TripFormValues = z.infer<typeof tripSchema>;
export type TripFormInput = z.input<typeof tripSchema>;

export const tourSchema = z.object({
  dayNumber: z.coerce.number().int().min(1, "El día debe ser al menos 1"),
  name: z.string().min(2, "Nombre del tour requerido"),
  description: z.string().optional().default(""),
  included: z.coerce.boolean().default(true),
  extraCost: z.coerce.number().min(0).optional().nullable(),
});

export type TourFormValues = z.infer<typeof tourSchema>;
export type TourFormInput = z.input<typeof tourSchema>;
