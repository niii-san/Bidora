import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchNotificationsAction } from "@/lib/actions/notifications";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/auth/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/listings", label: "Browse" },
  { href: "/listings?sort=ending_soon", label: "Ending soon" },
] as const;

export async function SiteHeader() {
  const user = await getCurrentUser();
  // Seed the bell so the unread badge is correct on first paint; live
  // updates arrive over the socket after hydration.
  const initialNotifications = user
    ? await fetchNotificationsAction(1)
    : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="ml-2 hidden items-center gap-1 md:flex">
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

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="text-muted-foreground hover:text-foreground"
            aria-label="Search auctions"
          >
            <Link href="/listings">
              <Search className="size-5" aria-hidden />
            </Link>
          </Button>

          {user ? (
            <>
              <Button
                asChild
                size="sm"
                className="hidden shadow-sm sm:inline-flex"
              >
                <Link href="/sell">
                  <Plus className="size-4" aria-hidden />
                  Sell
                </Link>
              </Button>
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
              <Button size="sm" asChild className="shadow-sm">
                <Link href="/signup">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
