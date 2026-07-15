import Link from "next/link";
import { Gavel } from "lucide-react";

const COLUMNS = [
  {
    heading: "Marketplace",
    links: [
      { href: "/listings", label: "Browse auctions" },
      { href: "/listings?sort=ending_soon", label: "Ending soon" },
      { href: "/listings?sort=most_bids", label: "Trending" },
      { href: "/watchlist", label: "Your watchlist" },
    ],
  },
  {
    heading: "Selling",
    links: [
      { href: "/sell", label: "Start selling" },
      { href: "/settings/verification", label: "Get verified" },
      { href: "/my-listings", label: "Your listings" },
      { href: "/orders", label: "Orders" },
    ],
  },
  {
    heading: "Account",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/wallet", label: "Wallet" },
      { href: "/notifications", label: "Notifications" },
      { href: "/settings", label: "Settings" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="grid content-start gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Gavel className="size-4" aria-hidden />
              </span>
              <span className="font-display text-xl tracking-tight">
                Bidora
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-muted-foreground">
              The marketplace where every price is earned. List it, bid on it,
              win it — with real bidders and transparent auctions.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.heading} className="grid content-start gap-3">
              <h3 className="text-sm font-semibold">{column.heading}</h3>
              <ul className="grid gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t pt-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Bidora. All rights reserved.</span>
          <span className="font-display italic">Going, going, gone.</span>
        </div>
      </div>
    </footer>
  );
}
