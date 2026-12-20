"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { TempleEditorForm } from "@/components/admin/TempleEditorForm";
import { ArrowLeft } from "lucide-react";

export default function NewTemplePage() {
  const router = useRouter();
  const { templesScope } = useAdmin();

  return (
    <div className="max-w-[960px] space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/temples"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface border border-border text-[13px] font-medium text-text-primary no-underline hover:bg-surface-alt transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Back to Temples</span>
        </Link>
      </div>

      <TempleEditorForm
        key={`create-${templesScope}`}
        mode="create"
        layout="page"
        defaultStateSlug={templesScope}
        onCancel={() => router.push("/admin/temples")}
        onSaved={() => router.push("/admin/temples")}
      />
    </div>
  );
}
