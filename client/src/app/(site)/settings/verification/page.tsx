import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Clock,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { KYC_DOCUMENT_LABELS, Verification } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { VerificationForm } from "@/components/settings/verification-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Seller verification" };

export default async function VerificationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const res = await apiFetch<{ verification: Verification | null }>(
    "/seller-verification/me"
  );
  const verification = res.ok ? (res.data?.verification ?? null) : null;

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Seller verification
        </h1>
        <p className="mt-1 text-muted-foreground">
          Verified sellers can list items for auction. Review is manual and
          usually quick.
        </p>
      </div>

      {user.sellerVerified ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <BadgeCheck className="size-6" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold">You&apos;re verified</h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Your seller badge is live on your profile and listings.
            </p>
            <Button asChild>
              <Link href="/sell">Sell an item</Link>
            </Button>
          </CardContent>
        </Card>
      ) : verification?.status === "pending" ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Clock className="size-6" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold">Under review</h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Your {KYC_DOCUMENT_LABELS[verification.documentType]} was
              submitted on {formatDateTime(verification.createdAt)}. A
              moderator will review it shortly.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" aria-hidden />
              {verification?.status === "rejected"
                ? "Resubmit your document"
                : "Verify your identity"}
            </CardTitle>
            <CardDescription>
              Upload a photo of a government-issued ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            {verification?.status === "rejected" && (
              <Alert variant="destructive">
                <TriangleAlert aria-hidden />
                <AlertTitle>Your last submission was rejected</AlertTitle>
                <AlertDescription>
                  {verification.rejectionReason ??
                    "Please submit a clearer document photo."}
                </AlertDescription>
              </Alert>
            )}
            <VerificationForm />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
