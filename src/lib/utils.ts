import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatea un número como pesos colombianos: $ 10.500.000
 * Sin decimales para valores enteros, con decimales si los tiene.
 */
export function formatCurrency(amount: number | unknown): string {
  const n =
    typeof amount === "object" && amount !== null && "toNumber" in (amount as Record<string, unknown>)
      ? (amount as { toNumber(): number }).toNumber()
      : Number(amount);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Formatea un número con puntos como separador de miles (sin símbolo).
 * Ejemplo: 10500000 → "10.500.000"
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Elimina puntos y caracteres no numéricos de un string formateado.
 * Ejemplo: "10.500.000" → 10500000
 */
export function parseCurrencyInput(formatted: string): number {
  const cleaned = formatted.replace(/[^0-9]/g, "");
  return cleaned ? parseInt(cleaned, 10) : 0;
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(date));
}
