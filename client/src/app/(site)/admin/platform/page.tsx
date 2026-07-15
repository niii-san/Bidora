import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { BidTier, PlatformSettings } from "@/lib/types";
import {
  BidTiersEditor,
  PlatformDefaultsForm,
  PreModerationForm,
} from "@/components/admin/platform-forms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Platform settings" };

export default async function AdminPlatformPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/admin");

  const [settingsRes, tiersRes] = await Promise.all([
    apiFetch<{ settings: PlatformSettings }>("/settings"),
    apiFetch<{ tiers: BidTier[] }>("/bid-increments"),
  ]);
  const settings = settingsRes.data?.settings ?? {
    preModerationEnabled: false,
    platformFeePercent: 0,
    defaultAntiSnipeWindowSecs: null,
    defaultAntiSnipeExtensionSecs: null,
  };
  const tiers = tiersRes.data?.tiers ?? [];

  return (
    <div className="grid max-w-3xl gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Listing moderation</CardTitle>
          <CardDescription>
            When enabled, every newly published listing waits in the review
            queue until a moderator approves it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PreModerationForm settings={settings} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fees &amp; auction defaults</CardTitle>
          <CardDescription>
            The platform&apos;s cut of each settled sale, and the anti-snipe
            timing applied to new listings that don&apos;t set their own.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PlatformDefaultsForm settings={settings} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bid increment ladder</CardTitle>
          <CardDescription>
            The minimum raise applied to bids, by current price. Tiers must
            increase and end with a catch-all.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BidTiersEditor tiers={tiers} />
        </CardContent>
      </Card>
    </div>
  );
}
