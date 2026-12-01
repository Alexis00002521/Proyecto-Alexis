"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { api } from "~/trpc/react";
import { Alert, AuthLayout, BackLink, IconField, PasswordField, PrimaryButton, UserIcon } from "./auth-ui";

const homeFor = (role: "ADMIN" | "SELLER") => (role === "ADMIN" ? "/admin" : "/caja");

export function LoginScreen() {
  const router = useRouter();
  const utils = api.useUtils();
  const me = api.user.me.useQuery();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Si ya hay una sesión válida, no mostramos el login otra vez
  useEffect(() => {
    if (me.data) router.replace(homeFor(me.data.role));
  }, [me.data, router]);

  const login = api.auth.login.useMutation({
    onSuccess: async (data) => {
      // Borra el "sin sesión" (null) que quedó en caché al abrir el login; si no, /admin
      // lo lee y devuelve al usuario a esta pantalla.
      await utils.user.me.reset();
      router.replace(homeFor(data.role));
    },
    onError: (e) => setError(e.message),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    login.mutate({ username, password });
  };

  return (
    <AuthLayout
      title="MiniSúper Pro"
      subtitle="Inicia sesión para continuar"
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <IconField
          label="Usuario"
          icon={<UserIcon className="h-5 w-5" />}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoFocus
          placeholder="Tu nombre de usuario"
          required
        />
        <PasswordField
          label="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />

        <div className="flex justify-end text-sm">
          <BackLink href="/olvide-contrasena">Olvidé mi contraseña</BackLink>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        <PrimaryButton loading={login.isPending} disabled={!username || !password}>
          Entrar
        </PrimaryButton>
      </form>
    </AuthLayout>
  );
}
