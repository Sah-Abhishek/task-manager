"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FolderKanban, ShieldCheck, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { NotificationsMenu } from "@/components/NotificationsMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

function MobileNav({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const items = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    ...(user?.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-72 border-r border-border bg-card p-4 shadow-elevated animate-in">
        <div className="mb-4 text-sm font-semibold">Team Tasks</div>
        <nav className="space-y-1">
          {items.map((it) => {
            const Icon = it.icon;
            const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent",
                )}
              >
                <Icon className="h-4 w-4" /> {it.label}
              </Link>
            );
          })}
        </nav>
        {user && (
          <button
            onClick={() => { onClose(); logout(); }}
            className="mt-4 w-full rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
          >
            Log out
          </button>
        )}
      </div>
    </div>
  );
}

export function AppShell({
  children,
  title,
  description,
  actions,
  breadcrumbs,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [user?.id]);

  return (
    <div className="relative min-h-screen">
      <Sidebar />
      {mobileOpen && <MobileNav onClose={() => setMobileOpen(false)} />}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            {breadcrumbs?.map((b, i) => (
              <span key={i} className="flex items-center gap-2 min-w-0">
                {i > 0 && <span className="text-muted-foreground/40">/</span>}
                {b.href ? (
                  <Link href={b.href} className="truncate text-muted-foreground hover:text-foreground">
                    {b.label}
                  </Link>
                ) : (
                  <span className="truncate font-medium">{b.label}</span>
                )}
              </span>
            ))}
          </div>
          <NotificationsMenu />
          <ThemeToggle />
          {user && <Avatar name={user.name} email={user.email} size={28} />}
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {(title || description || actions) && (
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                {title && <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>}
                {description && (
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                )}
              </div>
              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
