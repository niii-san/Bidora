import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchNotificationsAction } from "@/lib/actions/notifications";
import { NotificationsList } from "@/components/notifications/notifications-list";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const raw = await searchParams;
  const page = typeof raw.page === "string" ? Number(raw.page) || 1 : 1;
  const { notifications, pagination } = await fetchNotificationsAction(page);

  function pageHref(target: number): string {
    return target > 1 ? `/notifications?page=${target}` : "/notifications";
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Bell className="size-6 text-primary" aria-hidden />
          Notifications
        </h1>
        <p className="mt-1 text-muted-foreground">
          Auction activity and account updates.
        </p>
      </div>

      <NotificationsList items={notifications} />

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {pagination.hasPrev ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(pagination.page - 1)}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          <span className="px-2 text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {pagination.hasNext ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(pagination.page + 1)}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
