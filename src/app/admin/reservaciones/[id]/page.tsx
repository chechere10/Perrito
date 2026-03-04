import { getReservationById } from "@/actions/reservations";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  User,
  Plane,
  DollarSign,
  Calendar,
  CreditCard,
  Clock,
  Download,
} from "lucide-react";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { PaymentForm } from "@/components/admin/payment-form";
import { CancelReservationButton } from "@/components/admin/cancel-reservation-button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detalle de Reservación | OPEN Admin",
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

const methodLabels: Record<string, string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
  CARD_ONLINE: "Tarjeta / Online",
  OTHER: "Otro",
};

export default async function ReservacionDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const reservation = await getReservationById(id);

  if (!reservation) {
    notFound();
  }

  const ps = paymentStatusLabels[reservation.paymentStatus] || { label: reservation.paymentStatus, variant: "outline" as const };
  const rs = reservationStatusLabels[reservation.reservationStatus] || { label: reservation.reservationStatus, variant: "outline" as const };

  const progressPercent = reservation.agreedPrice > 0
    ? Math.round((reservation.totalPaid / reservation.agreedPrice) * 100)
    : 0;

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/reservaciones">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Detalle de Reservación</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={ps.variant}>{ps.label}</Badge>
              <Badge variant={rs.variant}>{rs.label}</Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {reservation.reservationStatus !== "CANCELLED" && (
            <>
              <PaymentForm
                reservationId={reservation.id}
                remainingBalance={reservation.remainingBalance}
              />
              <CancelReservationButton reservationId={reservation.id} />
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Client + Trip info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Client */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="font-semibold text-lg">{reservation.client.fullName}</p>
              <p className="text-sm text-muted-foreground">{reservation.client.document}</p>
              <p className="text-sm">{reservation.client.phone}</p>
              {reservation.client.address && (
                <p className="text-sm text-muted-foreground">{reservation.client.address}</p>
              )}
              <Link href={`/admin/clientes/${reservation.client.id}`}>
                <Button variant="link" size="sm" className="p-0 h-auto">
                  Ver perfil del cliente →
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Trip */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plane className="h-4 w-4" />
                Viaje
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="font-semibold text-lg">{reservation.trip.name}</p>
              <p className="text-sm text-muted-foreground">{reservation.trip.destination}</p>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {formatDate(reservation.trip.departureDate)} — {formatDate(reservation.trip.returnDate)}
              </div>
              <p className="text-sm">
                Precio base: <span className="font-mono">{formatCurrency(reservation.trip.pricePerPerson)}</span>
              </p>
              <Link href={`/admin/viajes/${reservation.trip.id}`}>
                <Button variant="link" size="sm" className="p-0 h-auto">
                  Ver detalles del viaje →
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Notes */}
          {reservation.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{reservation.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Financial + Payments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Resumen Financiero
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-lg bg-slate-50 p-4 text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Precio Acordado</p>
                  <p className="text-xl font-bold font-mono mt-1">{formatCurrency(reservation.agreedPrice)}</p>
                </div>
                <div className="rounded-lg bg-green-50 p-4 text-center">
                  <p className="text-xs text-green-600 uppercase tracking-wider">Total Pagado</p>
                  <p className="text-xl font-bold font-mono text-green-700 mt-1">{formatCurrency(reservation.totalPaid)}</p>
                </div>
                <div className="rounded-lg bg-red-50 p-4 text-center">
                  <p className="text-xs text-red-600 uppercase tracking-wider">Saldo Pendiente</p>
                  <p className="text-xl font-bold font-mono text-red-700 mt-1">{formatCurrency(reservation.remainingBalance)}</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Progreso de pago</span>
                  <span className="font-semibold">{progressPercent}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${
                      progressPercent >= 100
                        ? "bg-green-500"
                        : progressPercent >= 50
                        ? "bg-blue-500"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${Math.min(progressPercent, 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                Inscrito el {formatDateTime(reservation.enrolledAt)}
              </div>
            </CardContent>
          </Card>

          {/* Payment History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Historial de Abonos ({reservation.payments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {reservation.payments.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <CreditCard className="mx-auto h-8 w-8 mb-2 opacity-30" />
                  <p>No hay abonos registrados</p>
                  <p className="text-xs mt-1">Usa el botón &quot;Registrar Abono&quot; para agregar pagos</p>
                </div>
              ) : (
                <>
                  {/* Mobile: card layout */}
                  <div className="sm:hidden divide-y">
                    {reservation.payments.map((payment) => (
                      <div key={payment.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-green-600 text-lg">
                            +{formatCurrency(payment.amount)}
                          </span>
                          <a
                            href={`/api/comprobante/${payment.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="outline" size="sm" className="gap-1.5">
                              <Download className="h-4 w-4" />
                              PDF
                            </Button>
                          </a>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDateTime(payment.paymentDate)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            {methodLabels[payment.method] || payment.method}
                          </Badge>
                          {payment.reference && (
                            <span className="text-xs text-muted-foreground truncate">
                              {payment.reference}
                            </span>
                          )}
                        </div>
                        {payment.notes && (
                          <p className="text-xs text-muted-foreground">{payment.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Desktop: table layout */}
                  <div className="hidden sm:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha y Hora</TableHead>
                          <TableHead>Monto</TableHead>
                          <TableHead>Método</TableHead>
                          <TableHead>Referencia</TableHead>
                          <TableHead>Notas</TableHead>
                          <TableHead className="text-right">Comprobante</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reservation.payments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell className="whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="text-sm">{formatDateTime(payment.paymentDate)}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono font-semibold text-green-600">
                              +{formatCurrency(payment.amount)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {methodLabels[payment.method] || payment.method}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {payment.reference || "—"}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-50 truncate">
                              {payment.notes || "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <a
                                href={`/api/comprobante/${payment.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Button variant="ghost" size="sm" title="Descargar comprobante PDF">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </a>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
