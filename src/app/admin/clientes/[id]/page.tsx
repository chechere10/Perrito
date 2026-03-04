import { getClientById } from "@/actions/clients";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Edit,
  Phone,
  MapPin,
  FileText,
  Calendar,
  DollarSign,
} from "lucide-react";
import { DeleteClientButton } from "@/components/admin/delete-client-button";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detalle de Cliente | OPEN Admin",
};

const statusLabels: Record<string, string> = {
  CONFIRMED: "Confirmada",
  PENDING: "Pendiente",
  CANCELLED: "Cancelada",
};

const statusColors: Record<string, string> = {
  CONFIRMED: "bg-green-100 text-green-800",
  PENDING: "bg-yellow-100 text-yellow-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const paymentLabels: Record<string, string> = {
  PAID: "Pagado",
  PARTIAL: "Parcial",
  PENDING: "Pendiente",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getClientById(id);

  if (!client) {
    notFound();
  }

  const totalReservations = client.reservations.length;
  const activeReservations = client.reservations.filter(
    (r) => r.reservationStatus !== "CANCELLED"
  ).length;
  const totalPaid = client.reservations.reduce((acc, r) => {
    const v = typeof r.totalPaid === "object" && r.totalPaid !== null && "toNumber" in r.totalPaid
      ? (r.totalPaid as { toNumber(): number }).toNumber()
      : Number(r.totalPaid);
    return acc + v;
  }, 0);
  const totalPending = client.reservations.reduce((acc, r) => {
    const v = typeof r.remainingBalance === "object" && r.remainingBalance !== null && "toNumber" in r.remainingBalance
      ? (r.remainingBalance as { toNumber(): number }).toNumber()
      : Number(r.remainingBalance);
    return acc + v;
  }, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin/clientes">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{client.fullName}</h1>
            <p className="text-muted-foreground text-sm">
              Registrado el {formatDate(client.user.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/clientes/${id}/editar`}>
            <Button variant="outline" size="sm">
              <Edit className="mr-2 h-4 w-4" />
              Editar
            </Button>
          </Link>
          <DeleteClientButton clientId={id} clientName={client.fullName} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info del cliente */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Información de Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{client.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{client.document}</span>
              </div>
              {client.address && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{client.address}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Resumen Financiero</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Reservaciones</span>
                <span className="font-medium">{totalReservations}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Activas</span>
                <span className="font-medium">{activeReservations}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Pagado</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(totalPaid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Saldo Pendiente</span>
                <span className="font-medium text-orange-600">
                  {formatCurrency(totalPending)}
                </span>
              </div>
            </CardContent>
          </Card>

          {client.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {client.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Historial de reservaciones */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Historial de Reservaciones
              </CardTitle>
            </CardHeader>
            <CardContent>
              {client.reservations.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  Este cliente no tiene reservaciones aún.
                </p>
              ) : (
                <div className="space-y-4">
                  {client.reservations.map((reservation) => (
                    <div
                      key={reservation.id}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <Link
                            href={`/admin/viajes/${reservation.tripId}`}
                            className="font-medium hover:underline"
                          >
                            {reservation.trip.name}
                          </Link>
                          <p className="text-sm text-muted-foreground">
                            {reservation.trip.destination}, {reservation.trip.country}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            variant="secondary"
                            className={statusColors[reservation.reservationStatus] || ""}
                          >
                            {statusLabels[reservation.reservationStatus] || reservation.reservationStatus}
                          </Badge>
                          <Badge variant="outline">
                            {paymentLabels[reservation.paymentStatus] || reservation.paymentStatus}
                          </Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Precio acordado</span>
                          <p className="font-medium">
                            {formatCurrency(reservation.agreedPrice)}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Pagado</span>
                          <p className="font-medium text-green-600">
                            {formatCurrency(reservation.totalPaid)}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Pendiente</span>
                          <p className="font-medium text-orange-600">
                            {formatCurrency(reservation.remainingBalance)}
                          </p>
                        </div>
                      </div>

                      {/* Pagos */}
                      {reservation.payments.length > 0 && (
                        <>
                          <Separator />
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-muted-foreground uppercase">
                              Pagos registrados
                            </p>
                            {reservation.payments.map((payment) => (
                              <div
                                key={payment.id}
                                className="flex items-center justify-between text-sm bg-muted/50 rounded px-3 py-2"
                              >
                                <div className="flex items-center gap-2">
                                  <DollarSign className="h-3 w-3" />
                                  <span>{formatCurrency(payment.amount)}</span>
                                  <span className="text-muted-foreground">
                                    — {payment.method}
                                  </span>
                                </div>
                                <span className="text-muted-foreground">
                                  {formatDate(payment.paymentDate)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
