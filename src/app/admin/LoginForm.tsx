"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MIN_PASSWORD } from "@/lib/format";

export function LoginForm({ mode }: { mode: "setup" | "login" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = mode === "setup";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, name, username, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "No se pudo entrar. Inténtalo otra vez.");
        return;
      }
      router.refresh();
    } catch {
      setError("No hay conexión con el servidor. Revisa que la carta siga encendida.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="adm grid place-items-center px-4 py-8">
      <form onSubmit={submit} className="adm-card w-full max-w-sm p-7" noValidate>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-brand src="/marca/hb.png" alt="HCB · Hotel Ciego Bar" className="mx-auto mb-4 h-20 w-auto" />
        <h1 className="text-2xl text-[var(--gold-hi)]">
          {setup ? "Crea la cuenta del dueño" : "Acceso del personal"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {setup
            ? "Esta cuenta administra la carta y crea las cuentas de tus trabajadores. Los clientes ven la carta sin entrar."
            : "Entra con tu usuario y contraseña para agregar o cambiar botellas."}
        </p>

        {setup ? (
          <div className="mt-6">
            <label htmlFor="l-name" className="adm-label">
              Tu nombre
            </label>
            <input
              id="l-name"
              className="adm-input"
              value={name}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
        ) : null}

        <div className="mt-4">
          <label htmlFor="l-user" className="adm-label">
            Usuario
          </label>
          <input
            id="l-user"
            className="adm-input"
            value={username}
            maxLength={24}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus={!setup}
          />
          {setup ? <p className="adm-hint">Letras minúsculas y números, sin espacios. Ej.: dueno</p> : null}
        </div>

        <div className="mt-4">
          <label htmlFor="l-pw" className="adm-label">
            {setup ? `Contraseña (mínimo ${MIN_PASSWORD} caracteres)` : "Contraseña"}
          </label>
          <input
            id="l-pw"
            type="password"
            className="adm-input"
            autoComplete={setup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "l-error" : undefined}
          />
        </div>
        {error ? (
          <p id="l-error" role="alert" className="adm-error">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="adm-btn adm-btn-gold mt-5 w-full"
          disabled={busy || !username || !password || (setup && !name)}
        >
          {busy ? "Un momento…" : setup ? "Crear cuenta y entrar" : "Entrar al panel"}
        </button>
        <Link href="/" className="adm-btn mt-3 w-full">
          Ver la carta
        </Link>
      </form>
    </main>
  );
}
