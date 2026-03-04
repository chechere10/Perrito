import { getPayments } from "@/actions/reservations";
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
import { Eye, CreditCard, DollarSign, TrendingUp, Download } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PaymentFilters } from "@/components/admin/payment-filters";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gestión de Pagos | OPEN Admin",
};

const methodLabels: Record<string, string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
  CARD_ONLINE: "Tarjeta / Online",
  OTHER: "Otro",
};

export default async function AdminPagosPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; method?: string }>;
}) {
  const params = await searchParams;
  const payments = await getPayments(params);

  // Summary stats
  const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalPayments = payments.length;
  const paymentsByMethod: Record<string, number> = {};
  payments.forEach((p) => {
    paymentsByMethod[p.method] = (paymentsByMethod[p.method] || 0) + p.amount;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Gestión de Pagos</h1>
        <p className="text-slate-500">Historial de todos los abonos registrados</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-full bg-green-100 p-3">
              <DollarSign className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Recaudado</p>
              <p className="text-lg font-bold font-mono">{formatCurrency(totalCollected)}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-full bg-blue-100 p-3">
              <CreditCard className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Nº de Abonos</p>
              <p className="text-lg font-bold">{totalPayments}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-full bg-purple-100 p-3">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Promedio por Abono</p>
              <p className="text-lg font-bold font-mono">
                {totalPayments > 0 ? formatCurrency(totalCollected / totalPayments) : "$0"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <PaymentFilters />

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {/* Mobile: card layout */}
          <div className="sm:hidden divide-y">
            {payments.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                No se encontraron pagos
              </div>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-green-600 text-lg">
                      +{formatCurrency(p.amount)}
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/comprobante/${p.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm" className="gap-1.5">
                          <Download className="h-4 w-4" />
                          PDF
                        </Button>
                      </a>
                      <Link href={`/admin/reservaciones/${p.reservationId}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                  <p className="font-medium text-sm">{p.reservation.client.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.reservation.trip.name} · {p.reservation.trip.destination}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatDateTime(p.paymentDate)}</span>
                    <span>·</span>
                    <Badge variant="outline" className="text-xs">
                      {methodLabels[p.method] || p.method}
                    </Badge>
                  </div>
                  {p.reference && (
                    <p className="text-xs text-muted-foreground truncate">{p.reference}</p>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop: table layout */}
          <div className="hidden sm:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha y Hora</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Viaje</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>Referencia</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-slate-400">
                      No se encontraron pagos
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="whitespace-nowrap text-sm">
                        {formatDateTime(p.paymentDate)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{p.reservation.client.fullName}</p>
                        <p className="text-xs text-slate-400">{p.reservation.client.document}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{p.reservation.trip.name}</p>
                        <p className="text-xs text-slate-400">{p.reservation.trip.destination}</p>
                      </TableCell>
                      <TableCell className="font-mono font-semibold text-green-600">
                        +{formatCurrency(p.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {methodLabels[p.method] || p.method}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.reference || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={`/api/comprobante/${p.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="ghost" size="sm" title="Descargar comprobante PDF">
                              <Download className="h-4 w-4" />
                            </Button>
                          </a>
                          <Link href={`/admin/reservaciones/${p.reservationId}`}>
                            <Button variant="ghost" size="sm" title="Ver reservación">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
