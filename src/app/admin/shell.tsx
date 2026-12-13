"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const LegacyShell = dynamic(() => import("./legacy-shell"));

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  if (path === "/admin" || path.startsWith("/admin/dossiers/")) return children;
  return <LegacyShell>{children}</LegacyShell>;
}
