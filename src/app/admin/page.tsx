import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/server/auth/auth-config";
import { requirePermission, requireRecentAuth } from "@/lib/auth/guards";
import {
  listPlaces,
  listReports,
  listSuggestions,
  moderate,
} from "@/lib/repositories/editorial-queue";

async function moderateItem(form: FormData) {
  "use server";
  const session = await getAdminSession();
  if (!session) redirect("/api/auth/signin?callbackUrl=/admin");
  const id = z.uuid().parse(form.get("id"));
  const action = z
    .enum(["withdraw", "dismiss", "reject"])
    .parse(form.get("action"));
  const permissions = {
    withdraw: "temple:archive",
    dismiss: "correction:triage",
    reject: "temple:editorial_review",
  } as const;
  if (requirePermission(session, permissions[action]))
    throw new Error("Permission required.");
  if (action === "withdraw" && requireRecentAuth(session))
    redirect("/api/auth/signin?callbackUrl=/admin");
  await moderate(action, id, session.user.id);
  revalidatePath("/admin");
}

function ReviewButton({
  action,
  id,
}: {
  action: "withdraw" | "dismiss" | "reject";
  id: string;
}) {
  return (
    <form action={moderateItem}>
      <input name="id" type="hidden" value={id} />
      <button className="rounded border px-3 py-1" name="action" value={action}>
        {
          {
            withdraw: "Confirm withdrawal",
            dismiss: "Dismiss report",
            reject: "Reject suggestion",
          }[action]
        }
      </button>
    </form>
  );
}

export default async function Workbench({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/api/auth/signin?callbackUrl=/admin");
  const { q = "", page = "1" } = await searchParams;
  const current = /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
  const query = typeof q === "string" ? q.trim().slice(0, 150) : "";
  const permissions = session.user.permissions ?? [];
  const [places, reports, suggestions] = await Promise.all([
    listPlaces(query, current),
    permissions.includes("correction:triage") ? listReports() : null,
    permissions.includes("temple:editorial_review") ? listSuggestions() : null,
  ]);
  const href = (n: number) =>
    "/admin?q=" + encodeURIComponent(query) + "&page=" + n;
  return (
    <main className="mx-auto max-w-6xl space-y-7 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">
          Bharat Kshetra editorial desk
        </h1>
        <span>
          {session.user.name} ·{" "}
          <Link href="/api/auth/signout" prefetch={false}>
            Sign out
          </Link>
        </span>
      </header>
      <nav className="flex flex-wrap gap-5 underline">
        <a href="#places">Places and dossiers</a>
        {reports && <a href="#reports">Corrections</a>}
        {suggestions && <a href="#suggestions">Suggested claims</a>}
        <Link href="/admin/audit">Audit log</Link>
        <Link href="/admin/ingest">Imports</Link>
      </nav>
      <section id="places">
        <h2 className="mb-3 text-xl font-semibold">Places and dossiers</h2>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={query}
            aria-label="Place name"
            className="min-w-0 rounded border px-3 py-2"
          />
          <button className="rounded border px-3">Search</button>
        </form>
        {!places.length && <p>No matching places.</p>}
        <ul className="divide-y">
          {places.slice(0, 25).map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap justify-between gap-2 py-4"
            >
              <Link className="underline" href={"/admin/dossiers/" + p.id}>
                {p.primary_name} · {p.state_slug}
              </Link>
              <span>
                {p.status} · revision {p.revision}
                {p.published && " · published copy available"}
              </span>
              {permissions.includes("temple:archive") && (
                <details>
                  <summary>Withdraw place</summary>
                  <p>This removes the public pin and its published dossier.</p>
                  <ReviewButton action="withdraw" id={p.id} />
                </details>
              )}
            </li>
          ))}
        </ul>
        <nav className="flex gap-4 underline">
          {current > 1 && <Link href={href(current - 1)}>Previous</Link>}
          {places.length > 25 && <Link href={href(current + 1)}>Next</Link>}
        </nav>
      </section>
      {(
        [
          ["reports", "Corrections", reports],
          ["suggestions", "Suggested claims", suggestions],
        ] as const
      ).map(
        ([id, title, items]) =>
          items && (
            <section key={id} id={id}>
              <h2 className="text-xl font-semibold">{title}</h2>
              {!items.length && <p>Queue empty.</p>}
              <ul className="divide-y">
                {items.map((item) => (
                  <li key={item.id} className="space-y-2 py-4">
                    {item.place_id ? (
                      <Link
                        className="underline"
                        href={"/admin/dossiers/" + item.place_id}
                      >
                        {item.name}
                      </Link>
                    ) : (
                      item.name
                    )}
                    <p>
                      {item.category} · {item.body}
                    </p>
                    <p className="break-all">{item.source_url}</p>
                    <ReviewButton
                      action={id === "reports" ? "dismiss" : "reject"}
                      id={item.id}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </main>
  );
}
