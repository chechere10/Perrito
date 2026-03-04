import Image from "next/image";
import Link from "next/link";
import { Plane, MapPin, CreditCard, Users, ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      {/* ─── NAVBAR ──────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/logo.jpeg"
              alt="OPEN Viajes"
              width={48}
              height={48}
              className="rounded-full"
              priority
            />
            <span className="text-xl font-bold tracking-tight text-slate-900">
              OPEN <span className="text-cyan-600">Viajes</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/viajes"
              className="text-sm font-medium text-slate-600 hover:text-cyan-600 transition-colors"
            >
              Viajes Disponibles
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-slate-600 hover:text-cyan-600 transition-colors"
            >
              Iniciar Sesión
            </Link>
            <Button asChild size="sm">
              <Link href="/login">
                Portal de Clientes
              </Link>
            </Button>
          </nav>
          <Button variant="outline" size="sm" className="md:hidden" asChild>
            <Link href="/login">Ingresar</Link>
          </Button>
        </div>
      </header>

      {/* ─── HERO ────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-20 md:py-32">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/logo.jpeg"
              alt="OPEN Viajes Logo"
              width={180}
              height={180}
              className="mb-8 rounded-full shadow-2xl ring-4 ring-cyan-100"
              priority
            />
            <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-slate-900 md:text-6xl">
              OPEN
            </h1>
            <p className="mb-2 text-lg font-medium text-slate-500 md:text-xl">
              Nacional · Internacional
            </p>
            <p className="mb-8 text-2xl font-bold text-cyan-600 md:text-3xl">
              Máximo Entretenimiento
            </p>
            <p className="mb-10 max-w-2xl text-lg text-slate-600">
              Viajes con hotel, estadía, comida y tours incluidos a los mejores
              destinos del mundo. Reserva con anticipación y paga a tu ritmo con
              nuestro sistema de abonos.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button size="lg" className="gap-2 text-base" asChild>
                <Link href="/viajes">
                  Ver Viajes Disponibles
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-base" asChild>
                <Link href="/login">Acceder a Mi Cuenta</Link>
              </Button>
            </div>
          </div>
        </div>
        {/* Decorative gradient circles */}
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-cyan-100/40 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-blue-100/40 blur-3xl" />
      </section>

      {/* ─── FEATURES ────────────────────────────────── */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-slate-900">
            ¿Por qué viajar con <span className="text-cyan-600">OPEN</span>?
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                  <Plane className="h-7 w-7" />
                </div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  Viajes Completos
                </h3>
                <p className="text-sm text-slate-500">
                  Hotel, comida, transporte y tours. Solo preocúpate por
                  disfrutar.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-600">
                  <CreditCard className="h-7 w-7" />
                </div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  Paga a Crédito
                </h3>
                <p className="text-sm text-slate-500">
                  Reserva con meses de anticipación y ve abonando poco a poco
                  hasta la fecha del viaje.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-violet-50 text-violet-600">
                  <MapPin className="h-7 w-7" />
                </div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  Destinos Increíbles
                </h3>
                <p className="text-sm text-slate-500">
                  Viajes nacionales e internacionales a los mejores destinos de
                  Latinoamérica y el mundo.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <Users className="h-7 w-7" />
                </div>
                <h3 className="mb-2 font-semibold text-slate-900">
                  Grupos Exclusivos
                </h3>
                <p className="text-sm text-slate-500">
                  Viaja con grupos selectos. Cupos limitados para una mejor
                  experiencia.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ─── CTA ─────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-slate-900 to-cyan-900 py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <Star className="mx-auto mb-4 h-12 w-12 text-amber-400" />
          <h2 className="mb-4 text-3xl font-bold">
            ¿Listo para tu próxima aventura?
          </h2>
          <p className="mb-8 text-lg text-slate-300">
            Explora nuestros viajes disponibles y reserva tu lugar hoy.
            Asegura tu cupo con un primer abono y paga el resto cómodamente.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="gap-2 text-base"
            asChild
          >
            <Link href="/viajes">
              Explorar Viajes
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ─── FOOTER ──────────────────────────────────── */}
      <footer className="border-t bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 md:flex-row md:justify-between">
          <div className="flex items-center gap-2">
            <Image
              src="/logo.jpeg"
              alt="OPEN Viajes"
              width={32}
              height={32}
              className="rounded-full"
            />
            <span className="text-sm font-semibold text-slate-700">
              OPEN Viajes
            </span>
          </div>
          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} OPEN — Nacional · Internacional ·
            Máximo Entretenimiento
          </p>
        </div>
      </footer>
    </div>
  );
}
