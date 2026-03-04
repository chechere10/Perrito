import { z } from "zod/v4";

export const clientSchema = z.object({
  fullName: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  document: z.string().min(5, "Documento de identidad requerido"),
  phone: z.string().min(8, "Teléfono requerido"),
  address: z.string().default(""),
  notes: z.string().default(""),
});

export type ClientFormValues = z.input<typeof clientSchema>;

// Backward-compatible: update uses the same schema
export const clientUpdateSchema = clientSchema;

export type ClientUpdateFormValues = z.infer<typeof clientUpdateSchema>;
