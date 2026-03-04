"use client";

import * as React from "react";
import { cn, formatNumber } from "@/lib/utils";

interface CurrencyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "type"> {
  /** Valor numérico real (sin formato) */
  value: number | string;
  /** Callback con el valor numérico limpio */
  onChange: (value: number) => void;
}

/**
 * Input de moneda que formatea automáticamente con puntos como separadores de miles.
 * Ejemplo: al escribir 10500000, muestra "10.500.000"
 */
const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ className, value, onChange, placeholder = "0", ...props }, ref) => {
    const [displayValue, setDisplayValue] = React.useState(() => {
      const num = typeof value === "string" ? parseInt(value.replace(/[^0-9]/g, ""), 10) : value;
      return num && num > 0 ? formatNumber(num) : "";
    });

    // Sync displayValue when value prop changes externally
    React.useEffect(() => {
      const num = typeof value === "string" ? parseInt(String(value).replace(/[^0-9]/g, ""), 10) : Number(value);
      if (!isNaN(num) && num > 0) {
        setDisplayValue(formatNumber(num));
      } else if (num === 0 && displayValue !== "") {
        // Only clear if value is explicitly 0 and the user isn't typing
      }
    }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value;
      // Strip everything except digits
      const digitsOnly = raw.replace(/[^0-9]/g, "");

      if (digitsOnly === "") {
        setDisplayValue("");
        onChange(0);
        return;
      }

      const numericValue = parseInt(digitsOnly, 10);
      const formatted = formatNumber(numericValue);
      setDisplayValue(formatted);
      onChange(numericValue);
    }

    return (
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
          $
        </span>
        <input
          ref={ref}
          type="text"
          inputMode="numeric"
          className={cn(
            "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 pl-7 text-base shadow-xs transition-[color,box-shadow] outline-none file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            className
          )}
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          {...props}
        />
      </div>
    );
  }
);

CurrencyInput.displayName = "CurrencyInput";

export { CurrencyInput };
