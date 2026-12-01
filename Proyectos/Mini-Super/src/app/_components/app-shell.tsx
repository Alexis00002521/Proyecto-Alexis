"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { api } from "~/trpc/react";

const NAV = [
  { href: "/caja", label: "Caja", adminOnly: false },
  { href: "/reabastecer", label: "Reabastecer", adminOnly: false },
  { href: "/admin", label: "Administración", adminOnly: true },
];

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6 text-slate-600">
      {children}
    </div>
  );
}

/** Barra superior + guarda de sesión: sin sesión válida redirige al inicio de sesión. */
export function AppShell({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const utils = api.useUtils();
  const me = api.user.me.useQuery();
  const isAdmin = me.data?.role === "ADMIN";
  // Aviso al administrador: solicitudes de contraseña pendientes (se refresca cada 30 s)
  const pending = api.auth.pendingRequestCount.useQuery(undefined, {
    enabled: isAdmin,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (me.isSuccess && me.data === null) router.replace("/");
  }, [me.isSuccess, me.data, router]);

  const logoutMutation = api.auth.logout.useMutation();
  const logout = async () => {
    await logoutMutation.mutateAsync().catch(() => undefined);
    await utils.invalidate();
    router.replace("/");
  };

  if (me.isLoading) return <Centered>Cargando…</Centered>;
  if (!me.data) return <Centered>Redirigiendo al inicio de sesión…</Centered>;

  const user = me.data;

  if (user.status === "suspended") {
    return (
      <Centered>
        <div className="space-y-3 text-center">
          <p className="text-lg font-bold text-rose-700">Tu cuenta está suspendida</p>
          <button onClick={logout} className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white">
            Cerrar sesión
          </button>
        </div>
      </Centered>
    );
  }

  if (adminOnly && user.role !== "ADMIN") {
    return <Centered>Solo un administrador puede ver esta sección.</Centered>;
  }

  const pendingCount = pending.data ?? 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-extrabold tracking-tight">MiniSúper Pro</span>
            <nav className="flex gap-1">
              {NAV.filter((n) => !n.adminOnly || user.role === "ADMIN").map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    pathname === n.href
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {n.label}
                  {n.adminOnly && pendingCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {user.name} <span className="text-xs text-slate-400">({user.role === "ADMIN" ? "Admin" : "Cajero"})</span>
            </span>
            <button onClick={logout} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      {isAdmin && pendingCount > 0 && pathname !== "/admin" && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-sm">
            <p className="font-semibold text-amber-900">
              Tienes {pendingCount} {pendingCount === 1 ? "solicitud" : "solicitudes"} de contraseña pendiente{pendingCount === 1 ? "" : "s"}.
            </p>
            <Link href="/admin" className="font-bold text-amber-900 underline">
              Revisar
            </Link>
          </div>
        </div>
      )}
      <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
