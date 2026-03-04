"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Suspense } from "react";

function ClientSearchInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSearch = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    router.push(`/admin/clientes?${params.toString()}`);
  };

  return (
    <div className="mb-4">
      <div className="relative w-full sm:max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Buscar por nombre, email, documento o teléfono..."
          className="pl-9"
          defaultValue={searchParams.get("search") || ""}
          onChange={(e) => {
            const timeout = setTimeout(() => handleSearch(e.target.value), 400);
            return () => clearTimeout(timeout);
          }}
        />
      </div>
    </div>
  );
}

export function ClientSearch() {
  return (
    <Suspense fallback={<div className="mb-4 h-10" />}>
      <ClientSearchInner />
    </Suspense>
  );
}
