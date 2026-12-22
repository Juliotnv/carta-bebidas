"use client";

import { useState } from "react";
import { MIN_PASSWORD } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

type Confirm = { title: string; body: string; action: string; run: () => Promise<void> };

export function TeamTab({
  users,
  me,
  call,
  confirm,
}: {
  users: PublicUser[];
  me: PublicUser;
  call: (url: string, init: RequestInit, okText?: string) => Promise<boolean>;
  confirm: (c: Confirm) => void;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  return (
    <section aria-label="Equipo" className="space-y-5">
      <form
        className="adm-card space-y-4 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await call(
            "/api/users",
            { method: "POST", body: JSON.stringify({ name, username, password }) },
            "Cuenta creada.",
          );
          setBusy(false);
          if (ok) {
            setName("");
            setUsername("");
            setPassword("");
          }
        }}
      >
        <h2 className="text-base text-[var(--gold)]">Agregar un trabajador</h2>
        <p className="adm-hint !mt-0">
          Entra con su usuario y contraseña. Puede agregar y editar botellas, cambiar precios y marcarlas como
          agotadas. No puede eliminar botellas, cambiar los datos de la carta ni crear cuentas.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="t-name" className="adm-label">
              Nombre
            </label>
            <input id="t-name" className="adm-input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="t-user" className="adm-label">
              Usuario
            </label>
            <input
              id="t-user"
              className="adm-input"
              value={username}
              maxLength={24}
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="t-pw" className="adm-label">
              Contraseña (mín. {MIN_PASSWORD})
            </label>
            <input
              id="t-pw"
              type="text"
              className="adm-input"
              value={password}
              autoComplete="off"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        <p className="adm-hint !mt-0">El usuario va en minúsculas, sin espacios. Ej.: ana</p>
        <button type="submit" className="adm-btn adm-btn-gold" disabled={busy || !name || !username || password.length < MIN_PASSWORD}>
          {busy ? "Creando…" : "Crear cuenta"}
        </button>
      </form>

      <ul className="m-0 list-none space-y-2 p-0">
        {users.map((u) => (
          <li key={u.id} className="adm-card p-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-[140px] flex-1">
                <p className="m-0 font-semibold">
                  {u.name}
                  {u.id === me.id ? <span className="ml-2 text-xs font-normal text-[var(--muted)]">(tú)</span> : null}
                </p>
                <p className="m-0 text-sm text-[var(--muted)]">
                  Usuario: {u.username} · {u.role === "owner" ? "Dueño" : "Trabajador"}
                </p>
              </div>
              {u.role === "worker" ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => {
                      setResetFor(resetFor === u.id ? null : u.id);
                      setNewPassword("");
                    }}
                  >
                    Cambiar contraseña
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm adm-btn-danger"
                    onClick={() =>
                      confirm({
                        title: `Eliminar la cuenta de «${u.name}»`,
                        body: "Ya no podrá entrar al panel. Las botellas que agregó se quedan en la carta.",
                        action: "Eliminar cuenta",
                        run: async () => {
                          await call(`/api/users/${u.id}`, { method: "DELETE" }, "Cuenta eliminada.");
                        },
                      })
                    }
                  >
                    Eliminar
                  </button>
                </div>
              ) : null}
            </div>
            {resetFor === u.id ? (
              <form
                className="mt-3 flex flex-wrap items-end gap-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await call(
                    `/api/users/${u.id}`,
                    { method: "PUT", body: JSON.stringify({ password: newPassword }) },
                    "Contraseña cambiada.",
                  );
                  if (ok) setResetFor(null);
                }}
              >
                <div className="min-w-[200px] flex-1">
                  <label htmlFor={`rp-${u.id}`} className="adm-label">
                    Contraseña nueva para {u.name}
                  </label>
                  <input
                    id={`rp-${u.id}`}
                    className="adm-input"
                    value={newPassword}
                    autoComplete="off"
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="adm-btn adm-btn-gold" disabled={newPassword.length < MIN_PASSWORD}>
                  Guardar contraseña
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
