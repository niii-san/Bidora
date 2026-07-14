import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { fetchNotificationsAction } from "@/lib/actions/notifications";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/auth/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/listings", label: "Browse" },
  { href: "/sell", label: "Sell" },
] as const;

export async function SiteHeader() {
  const user = await getCurrentUser();
  // Seed the bell so the unread badge is correct on first paint; live
  // updates arrive over the socket after hydration.
  const initialNotifications = user
    ? await fetchNotificationsAction(1)
    : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Button
              key={link.href}
              variant="ghost"
              size="sm"
              asChild
              className="text-muted-foreground hover:text-foreground"
            >
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <NotificationBell
                initialUnread={initialNotifications?.unread ?? 0}
                initialItems={initialNotifications?.notifications ?? []}
              />
              <UserMenu user={user} />
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
