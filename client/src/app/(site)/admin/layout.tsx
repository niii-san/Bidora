import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin" && user.role !== "moderator") redirect("/");

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Staff area
          </h1>
          <p className="mt-1 text-muted-foreground">
            Signed in as {user.fullName} ({user.role}) —{" "}
            <Link
              href="/"
              className="text-primary underline-offset-4 hover:underline"
            >
              back to the marketplace
            </Link>
          </p>
        </div>
      </div>

      <AdminNav role={user.role} />

      {children}
    </div>
  );
}
