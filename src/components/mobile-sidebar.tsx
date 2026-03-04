"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Menu,
  LayoutDashboard,
  Plane,
  Users,
  BookOpen,
  CreditCard,
  BarChart3,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Plane,
  Users,
  BookOpen,
  CreditCard,
  BarChart3,
  User,
};

interface NavLink {
  href: string;
  label: string;
  icon: string;
}

interface MobileSidebarProps {
  links: NavLink[];
  title: string;
  subtitle: string;
  userName?: string;
  userEmail?: string;
  signOutAction?: React.ReactNode;
}

export function MobileSidebar({
  links,
  title,
  subtitle,
  userName,
  userEmail,
  signOutAction,
}: MobileSidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-white px-4 md:hidden">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.jpeg"
            alt="OPEN"
            width={32}
            height={32}
            className="rounded-full"
            style={{ width: 32, height: 32 }}
          />
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">{title}</p>
            <p className="text-[10px] text-slate-400">{subtitle}</p>
          </div>
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <div className="flex h-14 items-center gap-3 border-b px-4">
              <Image
                src="/logo.jpeg"
                alt="OPEN"
                width={32}
                height={32}
                className="rounded-full"
                style={{ width: 32, height: 32 }}
              />
              <div>
                <p className="text-sm font-bold text-slate-900">{title}</p>
                <p className="text-xs text-slate-400">{subtitle}</p>
              </div>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {links.map((link) => {
                const Icon = iconMap[link.icon];
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    {Icon && <Icon className="h-4 w-4" />}
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            {(userName || signOutAction) && (
              <div className="mt-auto border-t p-3">
                {userName && (
                  <div className="mb-2 rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-medium text-slate-900 truncate">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="text-xs text-slate-400 truncate">
                        {userEmail}
                      </p>
                    )}
                  </div>
                )}
                {signOutAction}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </header>
    </>
  );
}
