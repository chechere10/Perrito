"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import { Suspense, useCallback } from "react";

function TripFiltersInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "ALL") {
        params.set(name, value);
      } else {
        params.delete(name);
      }
      return params.toString();
    },
    [searchParams]
  );

  const handleSearch = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    router.push(`/admin/viajes?${params.toString()}`);
  };

  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
      <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Buscar por nombre, destino o país..."
          className="pl-9"
          defaultValue={searchParams.get("search") || ""}
          onChange={(e) => {
            const timeout = setTimeout(() => handleSearch(e.target.value), 400);
            return () => clearTimeout(timeout);
          }}
        />
      </div>

      <Select
        defaultValue={searchParams.get("status") || "ALL"}
        onValueChange={(value) =>
          router.push(`/admin/viajes?${createQueryString("status", value)}`)
        }
      >
        <SelectTrigger className="w-full sm:w-[160px]">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos</SelectItem>
          <SelectItem value="OPEN">Abierto</SelectItem>
          <SelectItem value="CLOSED">Cerrado</SelectItem>
          <SelectItem value="IN_PROGRESS">En curso</SelectItem>
          <SelectItem value="FINISHED">Finalizado</SelectItem>
          <SelectItem value="CANCELLED">Cancelado</SelectItem>
        </SelectContent>
      </Select>

      <Select
        defaultValue={searchParams.get("type") || "ALL"}
        onValueChange={(value) =>
          router.push(`/admin/viajes?${createQueryString("type", value)}`)
        }
      >
        <SelectTrigger className="w-full sm:w-[160px]">
          <SelectValue placeholder="Tipo" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos</SelectItem>
          <SelectItem value="NATIONAL">Nacional</SelectItem>
          <SelectItem value="INTERNATIONAL">Internacional</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export function TripFilters() {
  return (
    <Suspense fallback={<div className="mb-4 h-10" />}>
      <TripFiltersInner />
    </Suspense>
  );
}
