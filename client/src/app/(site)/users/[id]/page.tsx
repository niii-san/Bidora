import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Package, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { fetchUserReviewsAction } from "@/lib/actions/reviews";
import { PublicProfile } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { timeAgo } from "@/lib/format";
import { StarRating } from "@/components/reviews/star-rating";
import { ReportDialog } from "@/components/reports/report-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { VerifiedBadge } from "@/components/verified-badge";

async function getProfile(id: string): Promise<PublicProfile | null> {
  const res = await apiFetch<{ profile: PublicProfile }>(`/users/${id}`);
  return res.ok ? (res.data?.profile ?? null) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const profile = await getProfile(id);
  return { title: profile ? profile.fullName : "User not found" };
}

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) notFound();

  const [{ reviews, summary }, viewer] = await Promise.all([
    fetchUserReviewsAction(id),
    getCurrentUser(),
  ]);
  const canReport = Boolean(viewer) && viewer!.id !== profile.id;

  const avatarSrc = mediaUrl(profile.avatarUrl);
  const memberSince = new Date(profile.memberSince).toLocaleDateString(
    "en-GB",
    { month: "long", year: "numeric" }
  );

  const stats = [
    {
      icon: Star,
      label: "Rating",
      value:
        profile.ratingAverage !== null
          ? `${profile.ratingAverage} / 5 (${profile.ratingCount})`
          : "No ratings yet",
    },
    {
      icon: Package,
      label: "Completed transactions",
      value: String(profile.completedTransactionCount),
    },
    {
      icon: CalendarDays,
      label: "Member since",
      value: memberSince,
    },
  ] as const;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <Card>
        <CardContent className="flex flex-col items-start gap-6 pt-6 sm:flex-row">
          <Avatar className="size-24 border">
            {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
            <AvatarFallback className="bg-accent text-accent-foreground text-2xl font-semibold">
              {initials(profile.fullName)}
            </AvatarFallback>
          </Avatar>

          <div className="grid flex-1 gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {profile.fullName}
              </h1>
              {profile.sellerVerified && <VerifiedBadge />}
              {canReport && (
                <ReportDialog
                  targetType="user"
                  targetId={profile.id}
                  label={profile.fullName}
                />
              )}
            </div>

            {profile.location && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4" aria-hidden />
                {profile.location}
              </p>
            )}

            {profile.bio ? (
              <p className="text-sm leading-6 whitespace-pre-line">
                {profile.bio}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                This member hasn&apos;t written a bio yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, label, value }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="grid">
                <span className="text-xs text-muted-foreground">{label}</span>
                <span className="text-sm font-medium">{value}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <section className="grid gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Reviews</h2>
          {summary.count > 0 && (
            <div className="flex items-center gap-2">
              <StarRating value={summary.average} />
              <span className="text-sm text-muted-foreground">
                {summary.average} · {summary.count} review
                {summary.count === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reviews yet.</p>
        ) : (
          <ul className="grid gap-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <Card>
                  <CardContent className="grid gap-2 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium">
                        {review.author.fullName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        as {review.authorRole} · {timeAgo(review.createdAt)}
                      </span>
                    </div>
                    <StarRating value={review.rating} />
                    {review.comment && (
                      <p className="text-sm text-muted-foreground">
                        {review.comment}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
