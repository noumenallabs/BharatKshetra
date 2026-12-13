import { redirect } from "next/navigation";
import { getAdminSession } from "@/server/auth/auth-config";
import AdminShell from "./shell";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await getAdminSession()))
    redirect("/api/auth/signin?callbackUrl=/admin");
  return <AdminShell>{children}</AdminShell>;
}
