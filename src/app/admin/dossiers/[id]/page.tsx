import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { z } from "zod";
import { getAdminSession } from "@/server/auth/auth-config";
import { readDossier } from "@/lib/repositories/editorial-queue";
import { Editor } from "./editor";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/api/auth/signin?callbackUrl=/admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const record = await readDossier(id);
  if (!record) notFound();
  return (
    <main className="mx-auto max-w-4xl space-y-5 p-6">
      <Link className="underline" href="/admin">
        Back to editorial desk
      </Link>
      <h1 className="text-3xl font-semibold">{record.primary_name}</h1>
      <p>
        {record.status} · revision {record.revision} ·{" "}
        {record.published
          ? "A published copy is visible."
          : "No published dossier."}
      </p>
      <Editor
        key={record.revision}
        id={id}
        revision={record.revision}
        permissions={session.user.permissions ?? []}
        initial={JSON.stringify(record.draft ?? { claims: [] }, null, 2)}
      />
    </main>
  );
}
