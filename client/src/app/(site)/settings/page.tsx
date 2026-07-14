import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { fetchNotificationPreferencesAction } from "@/lib/actions/notifications";
import { ProfileForm } from "@/components/settings/profile-form";
import { AvatarForm } from "@/components/settings/avatar-form";
import { NotificationPreferencesForm } from "@/components/notifications/notification-preferences-form";
import { VerifiedBadge } from "@/components/verified-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notificationPrefs = await fetchNotificationPreferencesAction();

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Manage your public profile and account.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public profile</CardTitle>
          <CardDescription>
            What other members see on{" "}
            <Link
              href={`/users/${user.id}`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              your profile page
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <AvatarForm user={user} />
          <Separator />
          <ProfileForm user={user} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Selling on Bidora</CardTitle>
          <CardDescription>
            Verified sellers can list items for auction.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user.sellerVerified ? (
            <div className="flex items-center gap-3">
              <VerifiedBadge />
              <p className="text-sm text-muted-foreground">
                Your account is verified — you can list items.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">
                Verify your identity with a government ID to start selling.
              </p>
              <Button asChild size="sm">
                <Link href="/settings/verification">Get verified</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {notificationPrefs && (
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Choose which events reach you in-app and by email.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NotificationPreferencesForm
              initial={notificationPrefs.preferences}
              mutableTypes={notificationPrefs.mutableTypes}
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Your login and contact details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Email address</span>
            <span className="font-medium">{user.emailAddress}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Phone number</span>
            <span className="font-medium">{user.phoneNumber}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
