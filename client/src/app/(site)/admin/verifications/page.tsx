import type { Metadata } from "next";
import Link from "next/link";
import { FileSearch, Inbox } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KYC_DOCUMENT_LABELS,
  VerificationReviewItem,
  VerificationStatus,
} from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/format";
import {
  approveVerificationAction,
  rejectVerificationAction,
} from "@/lib/actions/admin";
import { ReviewActions } from "@/components/admin/review-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Verification queue" };

const STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export default async function VerificationsQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const status = (
    typeof raw.status === "string" ? raw.status : "pending"
  ) as VerificationStatus;

  const res = await apiFetch<{ verifications: VerificationReviewItem[] }>(
    `/admin/seller-verifications?status=${status}`
  );
  const verifications = res.ok ? (res.data?.verifications ?? []) : [];

  return (
    <div className="grid gap-4">
      <div className="flex gap-1">
        {STATUSES.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/verifications?status=${tab.value}`}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium transition-colors",
              status === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {verifications.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <Inbox className="size-10 text-muted-foreground" aria-hidden />
          <p className="text-sm text-muted-foreground">
            No {status} verification requests.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {verifications.map((verification) => {
            const avatarSrc = mediaUrl(verification.user.avatarUrl);
            return (
              <Card key={verification.id}>
                <CardContent className="flex flex-wrap items-center gap-4 py-4">
                  <Avatar className="size-10 border">
                    {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
                    <AvatarFallback className="bg-accent text-accent-foreground text-xs font-semibold">
                      {initials(verification.user.fullName)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/users/${verification.user.id}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {verification.user.fullName}
                      </Link>
                      <Badge variant="secondary">
                        {KYC_DOCUMENT_LABELS[verification.documentType]}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {verification.user.emailAddress} · submitted{" "}
                      {formatDateTime(verification.createdAt)}
                      {verification.status === "rejected" &&
                        verification.rejectionReason &&
                        ` · reason: ${verification.rejectionReason}`}
                    </p>
                  </div>

                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`/admin/verifications/${verification.id}/document`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileSearch className="size-4" aria-hidden />
                      View document
                    </a>
                  </Button>

                  {verification.status === "pending" && (
                    <ReviewActions
                      approveAction={approveVerificationAction.bind(
                        null,
                        verification.id
                      )}
                      rejectAction={rejectVerificationAction.bind(
                        null,
                        verification.id
                      )}
                      rejectPlaceholder="Why is this document being rejected?"
                    />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
