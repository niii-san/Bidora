import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Eye, Gavel, Tag } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/auth/user-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Dashboard" };

const sections = [
  {
    icon: Tag,
    title: "Your listings",
    empty: "Nothing on the block yet",
    description: "Items you put up for auction will show up here.",
  },
  {
    icon: Gavel,
    title: "Your bids",
    empty: "No bids placed",
    description: "Auctions you're competing in will show up here.",
  },
  {
    icon: Eye,
    title: "Watchlist",
    empty: "Not watching anything",
    description: "Keep an eye on items before you commit a bid.",
  },
] as const;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const firstName = user.fullName.split(/\s+/)[0];

  return (
    <div className="flex flex-1 flex-col bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <UserMenu user={user} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-muted-foreground">
            Here&apos;s what&apos;s happening with your marketplace activity.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {sections.map(({ icon: Icon, title, empty, description }) => (
            <Card key={title}>
              <CardHeader>
                <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <CardTitle className="text-base">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  {empty}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Gavel className="size-6" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold">
              The auction block is being built
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Listings, live bidding and instant buys are on the way. Your
              account is ready for opening day.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
