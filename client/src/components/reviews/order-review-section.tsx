"use client";

import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { submitReviewAction } from "@/lib/actions/reviews";
import { Review } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function OrderReviewSection({
  orderId,
  canReview,
  counterpartyName,
  initialReviews,
  initialMine,
}: {
  orderId: string;
  canReview: boolean;
  counterpartyName: string;
  initialReviews: Review[];
  initialMine: Review | null;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [mine, setMine] = useState<Review | null>(initialMine);

  const onSubmitted = (review: Review) => {
    setMine(review);
    setReviews((prev) => [review, ...prev.filter((r) => r.id !== review.id)]);
  };

  const others = reviews.filter((r) => r.id !== mine?.id);

  return (
    <div className="grid gap-4">
      {!canReview && reviews.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Reviews unlock once the order is completed.
        </p>
      )}

      {canReview && !mine && (
        <ReviewForm
          orderId={orderId}
          counterpartyName={counterpartyName}
          onSubmitted={onSubmitted}
        />
      )}

      {mine && (
        <ReviewCard review={mine} label="Your review" />
      )}

      {others.map((review) => (
        <ReviewCard
          key={review.id}
          review={review}
          label={`${review.author.fullName} · as ${review.authorRole}`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review, label }: { review: Review; label: string }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">
          {timeAgo(review.createdAt)}
        </span>
      </div>
      <StarRating value={review.rating} className="mt-1.5" />
      {review.comment && (
        <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>
      )}
    </div>
  );
}

function ReviewForm({
  orderId,
  counterpartyName,
  onSubmitted,
}: {
  orderId: string;
  counterpartyName: string;
  onSubmitted: (review: Review) => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    if (rating < 1) return setError("Pick a star rating first.");
    setError(null);
    startTransition(async () => {
      const res = await submitReviewAction(orderId, rating, comment.trim());
      if (res.error) return setError(res.error);
      if (res.review) onSubmitted(res.review);
    });
  };

  return (
    <div className="grid gap-3 rounded-lg border p-4">
      <p className="text-sm font-medium">Rate {counterpartyName}</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
          >
            <Star
              className={cn(
                "size-7 transition-colors",
                n <= (hover || rating)
                  ? "fill-amber-400 text-amber-400"
                  : "fill-muted text-muted-foreground/40",
              )}
            />
          </button>
        ))}
      </div>
      <Textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Share how the transaction went (optional)…"
        rows={3}
        maxLength={1000}
      />
      <div className="flex items-center justify-between gap-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button
          size="sm"
          className="ml-auto"
          onClick={submit}
          disabled={isPending}
        >
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Submit review
        </Button>
      </div>
    </div>
  );
}
