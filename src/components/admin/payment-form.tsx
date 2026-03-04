"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerPayment } from "@/actions/reservations";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

const methodLabels: Record<string, string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
  CARD_ONLINE: "Tarjeta / Online",
  OTHER: "Otro",
};

interface PaymentFormProps {
  reservationId: string;
  remainingBalance: number;
}

export function PaymentForm({ reservationId, remainingBalance }: PaymentFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<string>("");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || amount <= 0) {
      toast.error("El monto debe ser mayor a 0");
      return;
    }
    if (!method) {
      toast.error("Selecciona un método de pago");
      return;
    }
    if (amount > remainingBalance) {
      toast.error("El monto excede el saldo pendiente");
      return;
    }

    setLoading(true);
    const result = await registerPayment({
      reservationId,
      amount,
      method: method as "CASH" | "TRANSFER" | "CARD_ONLINE" | "OTHER",
      notes,
    });
    setLoading(false);

    if (result.success) {
      toast.success("Abono registrado correctamente");
      setOpen(false);
      setAmount(0);
      setMethod("");
      setNotes("");
      router.refresh();
    } else {
      toast.error(result.error || "Error al registrar el abono");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={remainingBalance <= 0}>
          <Plus className="mr-2 h-4 w-4" />
          Registrar Abono
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Abono</DialogTitle>
          <DialogDescription>
            Saldo pendiente: {formatCurrency(remainingBalance)}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Monto del abono *</Label>
            <CurrencyInput value={amount} onChange={setAmount} />
          </div>

          <div className="space-y-2">
            <Label>Método de pago *</Label>
            <Select onValueChange={setMethod} value={method}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar..." />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(methodLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Notas</Label>
            <Textarea
              placeholder="Observaciones..."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Registrar Abono
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
