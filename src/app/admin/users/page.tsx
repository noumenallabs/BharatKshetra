"use client";

import React, { useState } from "react";
import { Users, Shield, UserPlus, CheckCircle2, Search, Filter } from "lucide-react";
import { NotSavedNotice } from "@/app/admin/ui";
import type { AdminRole } from "@/server/auth/roles";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  lastActive: string;
}

const INITIAL_USERS: AdminUser[] = [
  {
    id: "usr-01",
    name: "Dr. K. S. Rama Rao",
    email: "ramarao.epigraphy@dvara.org",
    role: "fact_checker",
    active: true,
    lastActive: "10 mins ago",
  },
  {
    id: "usr-02",
    name: "S. V. Lakshmi",
    email: "lakshmi.telugu@dvara.org",
    role: "translator",
    active: true,
    lastActive: "2 hours ago",
  },
  {
    id: "usr-03",
    name: "M. N. Sastry",
    email: "sastry.editorial@dvara.org",
    role: "editor",
    active: true,
    lastActive: "1 day ago",
  },
  {
    id: "usr-04",
    name: "Prof. P. Venkateswarlu",
    email: "p.venkatesh@dvara.org",
    role: "publisher",
    active: true,
    lastActive: "3 days ago",
  },
  {
    id: "usr-05",
    name: "Platform Administrator",
    email: "admin@dvara.org",
    role: "administrator",
    active: true,
    lastActive: "Just now",
  },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_USERS);
  const [search, setSearch] = useState("");

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Editorial Staff & Role Management
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
            Role-based access control with separation of duties enforcement.
          </p>
          <NotSavedNotice>
            This is a sample list. Staff accounts aren&rsquo;t connected to the server yet, so changes and invites do
            nothing.
          </NotSavedNotice>
        </div>
        <button
          type="button"
          disabled
          title="Inviting staff isn't built yet"
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xs shadow-2xs text-[var(--color-text-inverse)] opacity-50 cursor-not-allowed"
          style={{ backgroundColor: "var(--color-accent)" }}
        >
          <UserPlus size={14} />
          <span>Invite Editorial Member</span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xs border bg-[var(--color-surface)] focus:outline-none focus:ring-1"
            style={{ borderColor: "var(--color-border)" }}
          />
        </div>
      </div>

      <div
        className="rounded-sm border overflow-hidden bg-[var(--color-surface)] shadow-2xs"
        style={{ borderColor: "var(--color-border)" }}
      >
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr
              className="border-b font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--color-surface-alt)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <th className="py-2.5 px-4">Member</th>
              <th className="py-2.5 px-4">Assigned Role</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Last Activity</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {filtered.map((user) => (
              <tr key={user.id} className="hover:bg-[var(--color-surface-alt)]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[var(--color-text-primary)]">{user.name}</div>
                  <div className="text-[var(--color-text-muted)] font-mono text-[11px]">{user.email}</div>
                </td>
                <td className="py-3 px-4">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs font-mono font-medium text-[11px] uppercase border"
                    style={{
                      backgroundColor: "var(--color-canvas)",
                      borderColor: "var(--color-border-muted)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <Shield size={11} style={{ color: "var(--color-brass)" }} />
                    <span>{user.role}</span>
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-[var(--color-status-verified)] font-medium">
                    <CheckCircle2 size={12} />
                    <span>Active</span>
                  </span>
                </td>
                <td className="py-3 px-4 text-[var(--color-text-muted)]">{user.lastActive}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    className="text-[11px] font-semibold hover:underline"
                    style={{ color: "var(--color-accent)" }}
                  >
                    Edit Role
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
