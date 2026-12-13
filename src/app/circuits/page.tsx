import Link from "next/link";
export default function CircuitsPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">Pilgrimage circuits</h1>
      <p className="my-4">No reviewed circuits are available yet.</p>
      <Link className="underline" href="/#place-list">
        Browse temples
      </Link>
    </section>
  );
}
