"use client";

import { useState, type FormEvent } from "react";

import { api } from "~/trpc/react";
import { Alert, AuthLayout, BackLink, IconField, KeyIcon, PrimaryButton, UserIcon } from "./auth-ui";

/** Vendedor que olvidó su contraseña: crea una solicitud para el administrador (sin correo). */
export function SellerForgotScreen() {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request = api.auth.requestSellerReset.useMutation({
    onSuccess: (data) => setMessage(data.message),
    onError: (e) => setError(e.message),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    request.mutate({ username });
  };

  return (
    <AuthLayout
      title="Olvidé mi contraseña"
      subtitle="Un administrador te asignará una contraseña temporal"
      footer={
        <div className="space-y-2">
          <p className="text-slate-500">
            ¿Eres administrador?{" "}
            <BackLink href="/recuperar-admin">Recupera tu contraseña aquí</BackLink>
          </p>
          <BackLink href="/">← Volver al inicio de sesión</BackLink>
        </div>
      }
    >
      {message ? (
        <div className="space-y-4">
          <Alert tone="success">{message}</Alert>
          <p className="text-center text-sm text-slate-500">
            Cuando el administrador te entregue la contraseña temporal, podrás iniciar sesión con ella.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <IconField
            label="Nombre de usuario"
            icon={<UserIcon className="h-5 w-5" />}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            placeholder="Tu usuario"
            required
          />
          {error && <Alert tone="error">{error}</Alert>}
          <PrimaryButton loading={request.isPending} disabled={!username.trim()}>
            <KeyIcon className="h-5 w-5" />
            Enviar solicitud
          </PrimaryButton>
        </form>
      )}
    </AuthLayout>
  );
}
