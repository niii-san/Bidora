import Link from "next/link";
import {
  ArrowRight,
  Flame,
  Gavel,
  Sparkles,
  ShieldCheck,
  Tag,
  Timer,
  Zap,
} from "lucide-react";
import { getHomepageRails } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logo } from "@/components/logo";
import { ListingRail } from "@/components/listings/listing-rail";

const features = [
  {
    icon: Tag,
    title: "List anything in minutes",
    description:
      "Snap it, price it, publish it. Your item goes in front of bidders instantly — no listing fees while we're in beta.",
  },
  {
    icon: Gavel,
    title: "Bid in real time",
    description:
      "Live auctions with transparent bid history. Set your ceiling and let Bidora outbid the room for you.",
  },
  {
    icon: Zap,
    title: "Or buy it now",
    description:
      "Skip the wait when a seller sets a buy-now price. One tap and it's yours.",
  },
] as const;

export default async function Home() {
  const rails = await getHomepageRails();
  const hasRails =
    rails.endingSoon.length > 0 ||
    rails.trending.length > 0 ||
    rails.newest.length > 0;

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Sign up</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-3xl rounded-full bg-primary/10 blur-3xl"
          />
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6 sm:py-32">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground shadow-sm">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden />
              The marketplace where every price is earned
            </span>
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              List it. Bid on it. <span className="text-primary">Win it.</span>
            </h1>
            <p className="max-w-xl text-lg leading-8 text-muted-foreground">
              Bidora is where your things find their true price. Sell to real
              bidders, hunt for deals, or buy instantly — all in one place.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/listings">
                  Browse live auctions
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/sell">Sell your first item</Link>
              </Button>
            </div>
          </div>
        </section>

        {hasRails && (
          <section className="border-t">
            <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6">
              <ListingRail
                title="Ending soon"
                icon={Timer}
                href="/listings?sort=ending_soon"
                listings={rails.endingSoon}
              />
              <ListingRail
                title="Trending now"
                icon={Flame}
                href="/listings?sort=most_bids"
                listings={rails.trending}
              />
              <ListingRail
                title="New arrivals"
                icon={Sparkles}
                href="/listings?sort=newest"
                listings={rails.newest}
              />
            </div>
          </section>
        )}

        <section className="border-t bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-16 sm:grid-cols-3 sm:px-6">
            {features.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="bg-card">
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <CardTitle className="text-base">{title}</CardTitle>
                  <CardDescription className="leading-6">
                    {description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Bidora</span>
          <span>Going, going, gone.</span>
        </div>
      </footer>
    </div>
  );
}
