"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminBackPageShell } from "@/app/admin/ui";
import { TempleEditorForm } from "@/components/admin/TempleEditorForm";

export default function NewTemplePage() {
  const router = useRouter();
  const { templesScope } = useAdmin();

  return (
    <AdminBackPageShell backHref="/admin/temples" backLabel="Back to Temples">
      <TempleEditorForm
        key={`create-${templesScope}`}
        mode="create"
        layout="page"
        defaultStateSlug={templesScope}
        onCancel={() => router.push("/admin/temples")}
        onSaved={() => router.push("/admin/temples")}
      />
    </AdminBackPageShell>
  );
}
