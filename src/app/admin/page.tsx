import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plane,
  Users,
  CreditCard,
  DollarSign,
  AlertTriangle,
  TrendingUp,
  CalendarDays,
  MapPin,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await auth();

  // Estadísticas generales
  const [totalTrips, activeTrips, totalClients, totalReservations, pendingPayments] =
    await Promise.all([
      prisma.trip.count(),
      prisma.trip.count({ where: { status: "OPEN" } }),
      prisma.client.count(),
      prisma.reservation.count(),
      prisma.reservation.count({
        where: { paymentStatus: { in: ["PENDING", "PARTIAL", "OVERDUE"] } },
      }),
    ]);

  // Total recaudado
  const totalCollected = await prisma.payment.aggregate({
    _sum: { amount: true },
    where: { verification: "VERIFIED" },
  });

  // Próximos viajes (salida en los próximos 30 días)
  const now = new Date();
  const in30Days = new Date(now);
  in30Days.setDate(in30Days.getDate() + 30);

  const upcomingTrips = await prisma.trip.findMany({
    where: {
      departureDate: { gte: now, lte: in30Days },
      status: "OPEN",
    },
    include: {
      _count: { select: { reservations: true } },
    },
    orderBy: { departureDate: "asc" },
    take: 5,
  });

  // Últimas reservaciones
  const recentReservations = await prisma.reservation.findMany({
    include: {
      client: { select: { fullName: true } },
      trip: { select: { name: true, destination: true } },
    },
    orderBy: { enrolledAt: "desc" },
    take: 5,
  });

  // Datos de ingresos mensuales (últimos 6 meses)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const payments = await prisma.payment.findMany({
    where: {
      verification: "VERIFIED",
      paymentDate: { gte: sixMonthsAgo },
    },
    select: { amount: true, paymentDate: true },
    orderBy: { paymentDate: "asc" },
  });

  const monthNames = [
    "Ene", "Feb", "Mar", "Abr", "May", "Jun",
    "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
  ];

  const monthlyRevenue: { month: string; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    monthlyRevenue.push({ month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`, total: 0 });
  }

  for (const p of payments) {
    const pd = new Date(p.paymentDate);
    const label = `${monthNames[pd.getMonth()]} ${pd.getFullYear()}`;
    const entry = monthlyRevenue.find((m) => m.month === label);
    if (entry) {
      const amt =
        typeof p.amount === "object" && p.amount !== null && "toNumber" in p.amount
          ? (p.amount as { toNumber(): number }).toNumber()
          : Number(p.amount);
      entry.total += amt;
    }
  }

  const stats = [
    {
      title: "Viajes Activos",
      value: activeTrips,
      subtitle: `${totalTrips} totales`,
      icon: Plane,
      color: "text-cyan-600",
      bg: "bg-cyan-50",
      href: "/admin/viajes",
    },
    {
      title: "Clientes",
      value: totalClients,
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-50",
      href: "/admin/clientes",
    },
    {
      title: "Reservaciones",
      value: totalReservations,
      icon: CreditCard,
      color: "text-green-600",
      bg: "bg-green-50",
      href: "/admin/reservaciones",
    },
    {
      title: "Pagos Pendientes",
      value: pendingPayments,
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
      href: "/admin/pagos",
    },
    {
      title: "Recaudado",
      value: formatCurrency(totalCollected._sum.amount || 0),
      icon: DollarSign,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: "/admin/pagos",
    },
  ];

  const reservationStatusColors: Record<string, string> = {
    CONFIRMED: "bg-green-100 text-green-800",
    PENDING: "bg-yellow-100 text-yellow-800",
    CANCELLED: "bg-red-100 text-red-800",
  };

  const reservationStatusLabels: Record<string, string> = {
    CONFIRMED: "Confirmada",
    PENDING: "Pendiente",
    CANCELLED: "Cancelada",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">
          Bienvenido, {session?.user?.name}. Resumen general del sistema.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  {stat.title}
                </CardTitle>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.bg}`}
                >
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                {stat.subtitle && (
                  <p className="mt-1 text-xs text-slate-400">{stat.subtitle}</p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Charts + Upcoming trips */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Revenue Chart */}
        <Card className="border-0 shadow-sm lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-cyan-600" />
              Ingresos Mensuales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={monthlyRevenue} />
          </CardContent>
        </Card>

        {/* Upcoming Trips */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-5 w-5 text-cyan-600" />
              Próximas Salidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingTrips.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No hay viajes en los próximos 30 días
              </p>
            ) : (
              <div className="space-y-4">
                {upcomingTrips.map((trip) => (
                  <Link
                    key={trip.id}
                    href={`/admin/viajes/${trip.id}`}
                    className="flex items-start gap-3 rounded-lg p-2 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 shrink-0">
                      <MapPin className="h-5 w-5 text-cyan-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{trip.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {trip.destination} · {trip._count.reservations}/{trip.maxCapacity} cupos
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-medium text-cyan-600">
                        {formatDate(trip.departureDate)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Reservations */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-5 w-5 text-cyan-600" />
              Reservaciones Recientes
            </CardTitle>
            <Link
              href="/admin/reservaciones"
              className="text-sm text-cyan-600 hover:underline"
            >
              Ver todas
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentReservations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No hay reservaciones registradas
            </p>
          ) : (
            <div className="space-y-3">
              {recentReservations.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-50">
                      <Users className="h-4 w-4 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{res.client.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        {res.trip.name} — {res.trip.destination}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right sm:text-right">
                      <p className="text-sm font-medium">
                        {formatCurrency(res.agreedPrice)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(res.enrolledAt)}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={reservationStatusColors[res.reservationStatus] || ""}
                    >
                      {reservationStatusLabels[res.reservationStatus] || res.reservationStatus}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Acciones Rápidas
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/admin/viajes/nuevo">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-4">
                <p className="font-medium text-slate-900">Crear nuevo viaje</p>
                <p className="text-sm text-slate-500">
                  Agrega un nuevo destino al catálogo
                </p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/clientes/nuevo">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-4">
                <p className="font-medium text-slate-900">Registrar cliente</p>
                <p className="text-sm text-slate-500">
                  Agrega un nuevo cliente al sistema
                </p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/pagos">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-4">
                <p className="font-medium text-slate-900">Registrar abono</p>
                <p className="text-sm text-slate-500">
                  Registrar un pago de un cliente
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
