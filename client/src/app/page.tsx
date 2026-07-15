import Link from "next/link";
import {
  ArrowRight,
  Flame,
  Gavel,
  Lock,
  Search,
  Sparkles,
  ShieldCheck,
  Star,
  Timer,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { getHomepageRails } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { ListingRail } from "@/components/listings/listing-rail";

const trustBadges = [
  { icon: Lock, label: "Escrow-protected payments" },
  { icon: ShieldCheck, label: "ID-verified sellers" },
  { icon: Star, label: "Two-way ratings" },
] as const;

const steps = [
  {
    icon: Search,
    title: "Find it",
    description:
      "Search live auctions across every category. Watch the ones you love and get pinged before they close.",
  },
  {
    icon: Gavel,
    title: "Bid it",
    description:
      "Set your maximum once — Bidora bids for you, only as high as it needs to, right up to your ceiling.",
  },
  {
    icon: Trophy,
    title: "Win it",
    description:
      "Win the auction, pay into escrow, and release once it arrives. Then leave a rating and do it again.",
  },
] as const;

const sellPoints = [
  {
    icon: Zap,
    title: "List in minutes",
    description: "Snap, price, publish. No listing fees while we're in beta.",
  },
  {
    icon: TrendingUp,
    title: "Reach real bidders",
    description:
      "Competitive auctions surface your item's true price — not a guess.",
  },
  {
    icon: ShieldCheck,
    title: "Get paid safely",
    description:
      "Funds sit in escrow until the buyer confirms delivery. No chargebacks.",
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
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/listings">Browse</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild className="shadow-sm">
              <Link href="/signup">Sign up</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[28rem] max-w-4xl rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 text-primary/[0.07] bg-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
          />
          <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-7 px-4 py-24 text-center sm:px-6 sm:py-32">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground shadow-soft">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              Live auctions running right now
            </span>

            <h1 className="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-balance sm:text-7xl">
              List it. Bid on it.{" "}
              <span className="text-primary">Win it.</span>
            </h1>

            <p className="max-w-xl text-lg leading-8 text-muted-foreground text-pretty">
              Bidora is where your things find their true price. Sell to real
              bidders, hunt for deals, and pay with confidence — every sale
              protected by escrow.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="shadow-sm">
                <Link href="/listings">
                  Browse live auctions
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/sell">Start selling</Link>
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {trustBadges.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"
                >
                  <Icon className="size-4 text-primary" aria-hidden />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Live rails */}
        {hasRails && (
          <section>
            <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6">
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

        {/* How it works */}
        <section className="border-t bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-3xl tracking-tight sm:text-4xl">
                How Bidora works
              </h2>
              <p className="mt-3 text-muted-foreground">
                Three steps from browsing to winning — with proxy bidding doing
                the hard part for you.
              </p>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <div
                  key={title}
                  className="relative rounded-2xl border bg-card p-6 shadow-soft"
                >
                  <span className="absolute right-5 top-5 font-display text-4xl text-primary/15">
                    {index + 1}
                  </span>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Selling */}
        <section className="border-t">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div>
              <span className="text-sm font-medium text-primary">
                For sellers
              </span>
              <h2 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">
                Turn clutter into the best price the market will pay
              </h2>
              <p className="mt-3 max-w-md text-muted-foreground">
                An auction doesn&apos;t guess what your item is worth — it finds
                out. List once and let bidders compete.
              </p>
              <Button asChild size="lg" className="mt-6 shadow-sm">
                <Link href="/sell">
                  Sell your first item
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {sellPoints.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border bg-card p-5 shadow-soft"
                >
                  <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground shadow-elevated sm:px-12">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 text-white/10 bg-grid"
              />
              <div className="relative mx-auto flex max-w-xl flex-col items-center gap-5">
                <h2 className="font-display text-3xl tracking-tight sm:text-4xl">
                  Your next win is one bid away
                </h2>
                <p className="text-primary-foreground/85">
                  Join Bidora free. Browse thousands of live auctions or list
                  your first item in minutes.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button size="lg" variant="secondary" asChild>
                    <Link href="/signup">Create your account</Link>
                  </Button>
                  <Button
                    size="lg"
                    asChild
                    className="border border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                  >
                    <Link href="/listings">Browse auctions</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
