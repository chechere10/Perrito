import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plane, CreditCard, DollarSign, Clock } from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const paymentStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "Pendiente", variant: "outline" },
  PARTIAL: { label: "Parcial", variant: "secondary" },
  PAID: { label: "Pagado", variant: "default" },
  OVERDUE: { label: "Vencido", variant: "destructive" },
};

export default async function ClienteDashboardPage() {
  const session = await auth();
  if (!session) return null;

  const client = await prisma.client.findFirst({
    where: { user: { email: session.user.email! } },
    include: {
      reservations: {
        include: { trip: true },
        orderBy: { enrolledAt: "desc" },
      },
    },
  });

  if (!client) {
    return (
      <div className="flex flex-col items-center py-20">
        <p className="text-lg text-slate-500">
          Tu perfil de cliente no está configurado aún. Contacta al administrador.
        </p>
      </div>
    );
  }

  const totalOwed = client.reservations.reduce(
    (sum, r) => sum + Number(r.remainingBalance),
    0
  );
  const totalPaid = client.reservations.reduce(
    (sum, r) => sum + Number(r.totalPaid),
    0
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          ¡Hola, {client.fullName.split(" ")[0]}!
        </h1>
        <p className="text-slate-500">
          Aquí puedes ver el resumen de tus viajes y pagos
        </p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 md:grid-cols-4">
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Mis Viajes
            </CardTitle>
            <Plane className="h-5 w-5 text-cyan-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{client.reservations.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Total Pagado
            </CardTitle>
            <CreditCard className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(totalPaid)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Saldo Pendiente
            </CardTitle>
            <DollarSign className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-600">
              {formatCurrency(totalOwed)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Próximo Viaje
            </CardTitle>
            <Clock className="h-5 w-5 text-violet-500" />
          </CardHeader>
          <CardContent>
            {client.reservations.length > 0 ? (
              <p className="text-sm font-medium text-slate-900 truncate">
                {client.reservations[0].trip.name}
              </p>
            ) : (
              <p className="text-sm text-slate-400">Sin viajes</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Reservaciones */}
      <h2 className="mb-4 text-lg font-semibold text-slate-900">
        Mis Reservaciones
      </h2>
      {client.reservations.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center py-12">
            <Plane className="mb-4 h-12 w-12 text-slate-300" />
            <p className="text-slate-500">
              Aún no tienes viajes reservados
            </p>
            <Link
              href="/viajes"
              className="mt-2 text-sm text-cyan-600 hover:underline"
            >
              Ver viajes disponibles →
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {client.reservations.map((res) => {
            const status = paymentStatusLabels[res.paymentStatus];
            const progress =
              Number(res.agreedPrice) > 0
                ? (Number(res.totalPaid) / Number(res.agreedPrice)) * 100
                : 0;

            return (
              <Card key={res.id} className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {res.trip.name}
                      </h3>
                      <p className="text-sm text-slate-500">
                        {res.trip.destination}, {res.trip.country}
                      </p>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>

                  <div className="mb-3 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Precio acordado:</span>
                      <span className="font-medium">
                        {formatCurrency(res.agreedPrice)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Abonado:</span>
                      <span className="font-medium text-green-600">
                        {formatCurrency(res.totalPaid)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Restante:</span>
                      <span className="font-medium text-amber-600">
                        {formatCurrency(res.remainingBalance)}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-cyan-500 transition-all"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {progress.toFixed(0)}% pagado
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
