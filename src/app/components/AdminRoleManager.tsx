"use client";

import React, { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface UserRecord {
  _id: Id<"users">;
  clerkId: string;
  name: string;
  email: string;
  role: "admin" | "mechanic" | "client";
  companyName?: string;
}

export default function AdminRoleManager({
  allUsers,
}: {
  allUsers: UserRecord[];
}) {
  const updateUserRole = useMutation(api.shop.updateUserRole);
  const seedTeamProfiles = useMutation(api.shop.seedTeamProfiles);
  const seedClientCompanies = useMutation(api.shop.seedClientCompanies);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "mechanic" | "client">("client");
  const [companyName, setCompanyName] = useState("");

  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<Id<"users"> | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleCreateAccess(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username,
          email,
          password,
          role,
          companyName,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al crear usuario");

      setFeedback(
        `Usuario @${data.username} creado con rol ${data.role.toUpperCase()}.`
      );
      setName("");
      setUsername("");
      setEmail("");
      setPassword("");
      setCompanyName("");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(
    userId: Id<"users">,
    newRole: "admin" | "mechanic" | "client",
    currentCompany?: string
  ) {
    setUpdatingId(userId);
    setFeedback(null);
    try {
      await updateUserRole({
        userId,
        role: newRole,
        companyName:
          newRole === "client"
            ? currentCompany || "Compañía Cliente"
            : "Purple Mechanics LLC",
      });
      setFeedback("Rol actualizado.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Error al actualizar rol"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSeedPresets() {
    setLoading(true);
    setFeedback(null);
    try {
      await seedTeamProfiles({});
      const res = await seedClientCompanies({});
      setFeedback(`Equipo cargado y ${res}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error al precargar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 mt-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-white">
              Crear Usuario con Contraseña y Rol
            </h3>
            <p className="text-sm text-slate-400">
              Crea credenciales directas en Clerk y asigna permisos en Convex al instante.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleSeedPresets}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            Precargar Equipo y 7 Flotas
          </button>
        </div>

        {feedback && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-purple-600/20 border border-purple-500/40 text-purple-200 text-xs font-medium">
            {feedback}
          </div>
        )}

        <form
          onSubmit={handleCreateAccess}
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Nombre completo o Flota"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Usuario (ej. northwest)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="password"
            required
            placeholder="Contraseña inicial"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="email"
            placeholder="Correo (opcional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Compañía (ej. North West)"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "admin" | "mechanic" | "client")
              }
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              <option value="client">CLIENTE</option>
              <option value="mechanic">MECANICO</option>
              <option value="admin">ADMIN</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold disabled:opacity-50"
            >
              {loading ? "Creando..." : "Crear"}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-1">
          Personas Registradas y Asignación de Roles
        </h3>
        <p className="text-sm text-slate-400 mb-4">
          Cambia el rol o la empresa de cualquier usuario registrado en el portal.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="py-3 px-4">Nombre</th>
                <th className="py-3 px-4">Correo</th>
                <th className="py-3 px-4">Compañía</th>
                <th className="py-3 px-4">Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm">
              {allUsers.map((user) => (
                <tr key={user._id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium text-white">
                    {user.name}
                  </td>
                  <td className="py-3 px-4 text-slate-400">{user.email}</td>
                  <td className="py-3 px-4">
                    <input
                      type="text"
                      defaultValue={user.companyName ?? ""}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== (user.companyName ?? "")) {
                          handleRoleChange(user._id, user.role, val);
                        }
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={user.role}
                      disabled={updatingId === user._id}
                      onChange={(e) =>
                        handleRoleChange(
                          user._id,
                          e.target.value as "admin" | "mechanic" | "client",
                          user.companyName
                        )
                      }
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <option value="admin">ADMIN</option>
                      <option value="mechanic">MECANICO</option>
                      <option value="client">CLIENTE</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}