"use client";

import { useState, type FormEvent } from "react";

import { PASSWORD_RULE_TEXT } from "~/lib/account-rules";
import { api } from "~/trpc/react";
import {
  Alert,
  AuthLayout,
  BackLink,
  IconField,
  MailIcon,
  PasswordField,
  PrimaryButton,
  ShieldIcon,
  UserIcon,
} from "./auth-ui";

type Step = "datos" | "codigo" | "listo";

/** Recuperación de contraseña de administrador: 1) datos y envío del código, 2) código + nueva contraseña. */
export function AdminRecoveryScreen() {
  const [step, setStep] = useState<Step>("datos");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestCode = api.auth.requestAdminCode.useMutation({
    onSuccess: (data) => {
      // Misma respuesta exista o no la cuenta: siempre pasamos al paso del código
      setNotice(data.message);
      setStep("codigo");
    },
    onError: (e) => setError(e.message),
  });

  const confirmReset = api.auth.confirmAdminReset.useMutation({
    onSuccess: (data) => {
      setNotice(data.message);
      setStep("listo");
    },
    onError: (e) => setError(e.message),
  });

  const submitDatos = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    requestCode.mutate({ username, email: email.trim() });
  };

  const submitCodigo = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirm) {
      setError("La confirmación no coincide con la nueva contraseña");
      return;
    }
    confirmReset.mutate({ username, code, newPassword });
  };

  const subtitle =
    step === "datos"
      ? "Usa el usuario y el correo registrados en tu cuenta"
      : step === "codigo"
        ? "Escribe el código de 6 dígitos que enviamos a tu correo"
        : "Contraseña actualizada";

  return (
    <AuthLayout
      title="Recuperar contraseña de administrador"
      subtitle={subtitle}
      footer={<BackLink href="/">← Volver al inicio de sesión</BackLink>}
    >
      {step === "datos" && (
        <form onSubmit={submitDatos} className="space-y-4" noValidate>
          <IconField
            label="Nombre de usuario"
            icon={<UserIcon className="h-5 w-5" />}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
          <IconField
            label="Correo electrónico"
            icon={<MailIcon className="h-5 w-5" />}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          {error && <Alert tone="error">{error}</Alert>}
          <PrimaryButton loading={requestCode.isPending} disabled={!username || !email}>
            Enviar código
          </PrimaryButton>
        </form>
      )}

      {step === "codigo" && (
        <form onSubmit={submitCodigo} className="space-y-4" noValidate>
          {notice && <Alert tone="success">{notice}</Alert>}
          <label className="block space-y-1.5 text-sm">
            <span className="font-semibold text-slate-600">Código de 6 dígitos</span>
            <input
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              autoFocus
              required
              placeholder="000000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-center text-2xl font-bold tracking-[0.5em] transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            />
          </label>
          <PasswordField
            label="Nueva contraseña"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
          <PasswordField
            label="Confirmar contraseña"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldIcon className="h-4 w-4 shrink-0 text-emerald-600" />
            {PASSWORD_RULE_TEXT}. El código vence en 10 minutos y admite 3 intentos.
          </p>
          {error && <Alert tone="error">{error}</Alert>}
          <PrimaryButton
            loading={confirmReset.isPending}
            disabled={code.length !== 6 || !newPassword || !confirm}
          >
            Cambiar contraseña
          </PrimaryButton>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep("datos");
            }}
            className="w-full text-center text-sm font-semibold text-slate-500 hover:text-slate-900"
          >
            Solicitar un código nuevo
          </button>
        </form>
      )}

      {step === "listo" && (
        <div className="space-y-4 text-center">
          <Alert tone="success">{notice}</Alert>
          <BackLink href="/">Ir al inicio de sesión</BackLink>
        </div>
      )}
    </AuthLayout>
  );
}
