"use client";

import React, { useState } from "react";
import { Edit2, Plus, Power } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { ROLE_LABELS } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { Role, User } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

export default function PenggunaPage() {
  const { users, currentUser, isLoadingData: loading, saveUser, toggleUserStatus, pushToast } = usePos();
  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePagination(users, 5);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("kasir");
  const [error, setError] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setUsername("");
    setEmail("");
    setPassword("");
    setRole("kasir");
    setError("");
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setName(u.name);
    setUsername(u.username);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!editing && password.length < 6) {
      setError("Password minimal 6 karakter untuk pengguna baru.");
      return;
    }
    const res = await saveUser({
      id: editing?.id,
      name,
      username,
      email,
      password: password || undefined,
      role,
      isActive: editing ? editing.isActive : true,
    });
    if (!res.ok) {
      setError(res.error ?? "Gagal menyimpan pengguna.");
      return;
    }
    pushToast({
      type: "success",
      title: editing ? "Pengguna diperbarui" : "Pengguna ditambahkan",
    });
    setModalOpen(false);
  };

  return (
    <AppShell title="Manajemen Pengguna" navKey="pengguna">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kelola akun dan hak akses role (Owner, Admin, Kasir, Staff).
          </p>
          <Button onClick={openCreate} className="w-full sm:w-auto shrink-0">
            <Plus className="h-4 w-4" />
            Tambah Pengguna
          </Button>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : (
        <Card>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Nama</th>
                  <th className="px-5 py-3">Username / Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Login Terakhir</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {paginatedItems.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {u.name}
                      {currentUser?.id === u.id && (
                        <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">(Anda)</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      <div className="font-mono">@{u.username}</div>
                      <div>{u.email}</div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant="info">{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {formatDateTime(u.lastLoginAt)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={u.isActive ? "success" : "neutral"}>
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.name}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        {currentUser?.id !== u.id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              const res = await toggleUserStatus(u.id);
                              if (res.ok) {
                                pushToast({
                                  type: "info",
                                  title: `Status ${u.name} diperbarui`,
                                });
                              } else {
                                pushToast({
                                  type: "error",
                                  title: res.error ?? "Gagal mengubah status",
                                });
                              }
                            }}
                            aria-label={`Ubah status ${u.name}`}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {paginatedItems.map((u) => (
              <div key={u.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {u.name}
                      {currentUser?.id === u.id && (
                        <span className="ml-1.5 text-xs text-emerald-600 dark:text-emerald-400">(Anda)</span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">@{u.username} · {u.email}</p>
                  </div>
                  <Badge variant="info">{ROLE_LABELS[u.role]}</Badge>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Badge variant={u.isActive ? "success" : "neutral"}>
                    {u.isActive ? "Aktif" : "Nonaktif"}
                  </Badge>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(u)}>
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {currentUser?.id !== u.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          const res = await toggleUserStatus(u.id);
                          if (res.ok) {
                            pushToast({ type: "info", title: `Status ${u.name} diperbarui` });
                          } else {
                            pushToast({ type: "error", title: res.error ?? "Gagal mengubah status" });
                          }
                        }}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
        )}
      </div>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Pengguna" : "Tambah Pengguna"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nama Lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label={editing ? "Password Baru (Opsional)" : "Password"}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={editing ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
            required={!editing}
          />
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            options={[
              { value: "owner", label: "Owner" },
              { value: "admin", label: "Admin" },
              { value: "kasir", label: "Kasir" },
              { value: "staff", label: "Staff Gudang" },
            ]}
          />
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Pengguna</Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
