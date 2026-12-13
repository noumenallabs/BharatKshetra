"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const actions = [
  ["save", "Save draft", "temple:edit_draft"],
  ["review", "Mark reviewed", "temple:editorial_review"],
  ["publish", "Publish", "temple:publish"],
  ["unpublish", "Unpublish", "temple:unpublish"],
] as const;

export function Editor({
  id,
  revision,
  permissions,
  initial,
}: {
  id: string;
  revision: number;
  permissions: string[];
  initial: string;
}) {
  const router = useRouter();
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function change(action: string) {
    setBusy(true);
    try {
      const draft = action === "save" ? JSON.parse(text) : undefined;
      const response = await fetch("/api/v1/admin/dossiers/" + id, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "If-Match": '"' + revision + '"',
        },
        body: JSON.stringify({ action, draft }),
      });
      if (response.ok) {
        router.refresh();
        return;
      }
      setMessage((await response.json()).error?.message ?? "Change failed.");
    } catch (error) {
      setMessage(
        error instanceof SyntaxError
          ? "Check the JSON syntax."
          : "Connection failed. Reload to verify the current revision.",
      );
    }
    setBusy(false);
  }
  return (
    <section className="space-y-4">
      <label htmlFor="draft">Dossier JSON</label>
      <p>
        Each claim needs text, a kind (inscription, official_record, scholarly
        or oral_tradition) and citations with a title and URL.
      </p>
      <textarea
        id="draft"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full rounded border p-4 font-mono"
        rows={18}
        readOnly={!permissions.includes("temple:edit_draft") || busy}
      />
      <div className="flex flex-wrap gap-3">
        {actions.map(
          ([action, title, permission]) =>
            permissions.includes(permission) && (
              <button
                className="rounded border px-4 py-2 disabled:opacity-50"
                key={action}
                disabled={busy || (action !== "save" && text !== initial)}
                onClick={() => change(action)}
              >
                {title}
              </button>
            ),
        )}
      </div>
      <p role="status">{busy ? "Updating…" : message}</p>
      <a href={"/api/auth/signin?callbackUrl=/admin/dossiers/" + id}>
        Sign in again for publishing
      </a>
    </section>
  );
}
