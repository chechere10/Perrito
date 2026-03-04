import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Plane,
  Users,
  BookOpen,
  CreditCard,
  BarChart3,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MobileSidebar } from "@/components/mobile-sidebar";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/viajes", label: "Viajes", icon: "Plane" },
  { href: "/admin/clientes", label: "Clientes", icon: "Users" },
  { href: "/admin/reservaciones", label: "Reservaciones", icon: "BookOpen" },
  { href: "/admin/pagos", label: "Pagos", icon: "CreditCard" },
  { href: "/admin/reportes", label: "Reportes", icon: "BarChart3" },
];

const adminLinksWithIcons = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/viajes", label: "Viajes", icon: Plane },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/reservaciones", label: "Reservaciones", icon: BookOpen },
  { href: "/admin/pagos", label: "Pagos", icon: CreditCard },
  { href: "/admin/reportes", label: "Reportes", icon: BarChart3 },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const signOutButton = (
    <form
      action={async () => {
        "use server";
        const { signOut } = await import("@/lib/auth");
        await signOut({ redirectTo: "/login" });
      }}
    >
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-2 text-red-500 hover:bg-red-50 hover:text-red-700"
        type="submit"
      >
        <LogOut className="h-4 w-4" />
        Cerrar Sesión
      </Button>
    </form>
  );

  return (
    <div className="flex min-h-screen">
      {/* Mobile sidebar */}
      <MobileSidebar
        links={adminLinks}
        title="OPEN Viajes"
        subtitle="Panel Admin"
        userName={session.user.name ?? undefined}
        userEmail={session.user.email ?? undefined}
        signOutAction={signOutButton}
      />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b px-4">
          <Image
            src="/logo.jpeg"
            alt="OPEN"
            width={36}
            height={36}
            className="rounded-full"
            style={{ width: 36, height: 36 }}
          />
          <div>
            <p className="text-sm font-bold text-slate-900">OPEN Viajes</p>
            <p className="text-xs text-slate-400">Panel Admin</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {adminLinksWithIcons.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          ))}
        </nav>

        <Separator />
        <div className="p-3">
          <div className="mb-2 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-900 truncate">
              {session.user.name}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {session.user.email}
            </p>
          </div>
          {signOutButton}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 bg-slate-50 pt-14 md:pt-0 md:ml-64">
        <div className="p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
