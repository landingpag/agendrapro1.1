"use client";

import { FormEvent, useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { AdminDashboard } from "@/components/admin-dashboard";
import { Button, Field, Input } from "@/components/ui";
import { useAgendaStore } from "@/lib/store";

const SESSION_KEY = "genuinos-mid-admin-session";
const DEMO_PASSWORD = "admin123";

export default function AdminPage() {
  const store = useAgendaStore();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setIsLoggedIn(window.localStorage.getItem(SESSION_KEY) === "true");
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const configuredPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || DEMO_PASSWORD;
    if (password !== configuredPassword) {
      setError("Contraseña incorrecta.");
      return;
    }
    window.localStorage.setItem(SESSION_KEY, "true");
    setIsLoggedIn(true);
  }

  if (isLoggedIn) {
    return (
      <main>
        <AdminDashboard store={store} />
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-smoke px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg bg-white p-6 shadow-premium">
        <div className="grid size-12 place-items-center rounded-md bg-ink text-gold">
          <LockKeyhole size={23} />
        </div>
        <h1 className="mt-5 text-2xl font-semibold text-ink">Panel admin</h1>
        <p className="mt-2 text-sm leading-6 text-steel/70">
          Acceso privado para administrar citas, servicios y barberos de Genuinos Mid.
        </p>
        <div className="mt-6">
          <Field label="Contraseña">
            <Input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              placeholder="admin123"
            />
          </Field>
        </div>
        {error ? <p className="mt-3 text-sm font-medium text-red-700">{error}</p> : null}
        <Button type="submit" className="mt-6 w-full">
          Entrar
        </Button>
      </form>
    </main>
  );
}
