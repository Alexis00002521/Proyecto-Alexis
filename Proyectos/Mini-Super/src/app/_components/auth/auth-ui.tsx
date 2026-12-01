"use client";

import Link from "next/link";
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

/** Fondo con degradado y patrón sutil + tarjeta centrada (login y recuperación). */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 p-4 sm:p-6">
      {/* Patrón de puntos decorativo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="auth-card relative w-full max-w-md rounded-3xl bg-white/95 p-6 text-slate-900 shadow-2xl ring-1 ring-white/20 backdrop-blur sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-900/30">
            <StoreIcon className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
        {footer && <div className="mt-6 text-center text-sm">{footer}</div>}
      </div>
    </main>
  );
}

/** Campo de texto con ícono a la izquierda. */
export function IconField({
  label,
  icon,
  ...inputProps
}: { label: string; icon: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-semibold text-slate-600">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
          {icon}
        </span>
        <input
          {...inputProps}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-slate-900 transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
        />
      </span>
    </label>
  );
}

/** Campo de contraseña con botón para mostrar u ocultar el texto. */
export function PasswordField({
  label,
  ...inputProps
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-semibold text-slate-600">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
          <LockIcon className="h-5 w-5" />
        </span>
        <input
          {...inputProps}
          type={visible ? "text" : "password"}
          autoComplete={inputProps.autoComplete ?? "current-password"}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-11 text-slate-900 transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute inset-y-0 right-2 flex items-center rounded-lg px-2 text-slate-400 transition hover:text-slate-700"
        >
          {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </span>
    </label>
  );
}

export function PrimaryButton({
  loading,
  children,
  ...props
}: { loading?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      {...props}
      disabled={Boolean(loading) || Boolean(props.disabled)}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 py-3 font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:from-emerald-700 hover:to-emerald-600 hover:shadow-emerald-600/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      )}
      {children}
    </button>
  );
}

export function Alert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  const styles =
    tone === "error"
      ? "bg-rose-50 text-rose-700 ring-rose-200"
      : "bg-emerald-50 text-emerald-800 ring-emerald-200";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl p-3 text-sm font-semibold ring-1 ${styles}`}>
      {children}
    </div>
  );
}

export const BackLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-slate-500 transition hover:text-slate-900">
    {children}
  </Link>
);

/* ───────────── Íconos (SVG inline, sin dependencias) ───────────── */

type IconProps = { className?: string };
const svgProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const StoreIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0" />
    <path d="M5 21V12M19 21V12M3 21h18" />
    <path d="M9 21v-5h6v5" />
  </svg>
);
export const UserIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </svg>
);
export const MailIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </svg>
);
export const LockIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </svg>
);
export const KeyIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <circle cx="8" cy="15" r="4" />
    <path d="M11 12l9-9M17 6l3 3M14 9l2 2" />
  </svg>
);
export const ShieldIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
  </svg>
);
export const EyeIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const EyeOffIcon = ({ className }: IconProps) => (
  <svg {...svgProps} className={className} aria-hidden>
    <path d="M3 3l18 18M10.6 10.6a3 3 0 004.2 4.2M9.9 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17.5 17.5 0 01-3.2 4.1M6.6 6.6A17.5 17.5 0 002 12s3.6 7 10 7a9.8 9.8 0 005.1-1.4" />
  </svg>
);
