import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  Gavel,
  Scale,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchAdminAnalyticsAction } from "@/lib/actions/analytics";
import { formatPrice } from "@/lib/types";
import { StatCard } from "@/components/analytics/stat-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Analytics" };

export default async function AdminAnalyticsPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "moderator") redirect("/admin");

  const analytics = await fetchAdminAnalyticsAction();
  if (!analytics) {
    return (
      <p className="text-sm text-muted-foreground">
        Analytics are unavailable right now.
      </p>
    );
  }

  const maxGmv = Math.max(1, ...analytics.categories.map((c) => c.gmv));

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <BarChart3 className="size-5 text-primary" aria-hidden />
          Analytics
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Marketplace health at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="GMV"
          value={formatPrice(analytics.gmv)}
          hint="gross merchandise value"
        />
        <StatCard
          icon={Gavel}
          label="Active auctions"
          value={analytics.activeAuctions}
        />
        <StatCard icon={Users} label="Total users" value={analytics.totalUsers} />
        <StatCard
          icon={ShoppingBag}
          label="Orders"
          value={analytics.totalOrders}
        />
        <StatCard
          icon={Activity}
          label="Active today (DAU)"
          value={analytics.dau}
        />
        <StatCard
          icon={Activity}
          label="Active this week (WAU)"
          value={analytics.wau}
        />
        <StatCard
          icon={Scale}
          label="Open disputes"
          value={analytics.openDisputes}
        />
        <StatCard
          icon={Scale}
          label="Dispute rate"
          value={`${analytics.disputeRatePercent}%`}
          hint="disputes ÷ orders"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category performance</CardTitle>
          <CardDescription>
            Gross sales, sold count and live listings by category.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <ul className="grid gap-3">
              {analytics.categories.map((c) => (
                <li key={c.name} className="grid gap-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-muted-foreground">
                      {formatPrice(c.gmv)} · {c.sold} sold · {c.activeListings}{" "}
                      live
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.round((c.gmv / maxGmv) * 100)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
