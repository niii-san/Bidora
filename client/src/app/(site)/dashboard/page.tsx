import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Eye, Gavel, Tag } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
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
    <>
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
    </>
  );
}
