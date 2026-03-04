import { getReservations } from "@/actions/reservations";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Eye } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ReservationFilters } from "@/components/admin/reservation-filters";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reservaciones | OPEN Admin",
};

const paymentStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "Pendiente", variant: "outline" },
  PARTIAL: { label: "Parcial", variant: "secondary" },
  PAID: { label: "Pagado", variant: "default" },
  OVERDUE: { label: "Vencido", variant: "destructive" },
};

const reservationStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  CONFIRMED: { label: "Confirmada", variant: "default" },
  ON_HOLD: { label: "En espera", variant: "secondary" },
  CANCELLED: { label: "Cancelada", variant: "destructive" },
};

export default async function AdminReservacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; paymentStatus?: string; reservationStatus?: string }>;
}) {
  const params = await searchParams;
  const reservations = await getReservations(params);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reservaciones</h1>
          <p className="text-slate-500">Gestiona las inscripciones de clientes a viajes</p>
        </div>
        <Link href="/admin/reservaciones/nueva">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Reservación
          </Button>
        </Link>
      </div>

      <ReservationFilters />

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-200">
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Viaje</TableHead>
                <TableHead>Precio Acordado</TableHead>
                <TableHead>Pagado</TableHead>
                <TableHead>Saldo</TableHead>
                <TableHead>Pago</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reservations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center text-slate-400">
                    No se encontraron reservaciones
                  </TableCell>
                </TableRow>
              ) : (
                reservations.map((r) => {
                  const ps = paymentStatusLabels[r.paymentStatus] || { label: r.paymentStatus, variant: "outline" as const };
                  const rs = reservationStatusLabels[r.reservationStatus] || { label: r.reservationStatus, variant: "outline" as const };

                  return (
                    <TableRow key={r.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">{r.client.fullName}</p>
                        <p className="text-xs text-slate-400">{r.client.document}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{r.trip.name}</p>
                        <p className="text-xs text-slate-400">
                          {r.trip.destination} · {formatDate(r.trip.departureDate)}
                        </p>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {formatCurrency(r.agreedPrice)}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-green-600">
                        {formatCurrency(r.totalPaid)}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-red-600 font-semibold">
                        {formatCurrency(r.remainingBalance)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={ps.variant}>{ps.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={rs.variant}>{rs.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/admin/reservaciones/${r.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
