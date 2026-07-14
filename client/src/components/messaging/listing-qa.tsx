"use client";

import { useState, useTransition } from "react";
import { Loader2, MessageCircleQuestion } from "lucide-react";
import {
  answerQuestionAction,
  askQuestionAction,
} from "@/lib/actions/messaging";
import { ListingQuestion } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ListingQa({
  listingId,
  initialQuestions,
  canAsk,
  isSeller,
}: {
  listingId: string;
  initialQuestions: ListingQuestion[];
  canAsk: boolean;
  isSeller: boolean;
}) {
  const [questions, setQuestions] = useState(initialQuestions);

  const upsert = (q: ListingQuestion) =>
    setQuestions((prev) => {
      const exists = prev.some((item) => item.id === q.id);
      return exists
        ? prev.map((item) => (item.id === q.id ? q : item))
        : [...prev, q];
    });

  return (
    <section className="grid gap-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <MessageCircleQuestion className="size-5 text-primary" aria-hidden />
        Questions &amp; answers
      </h2>

      {canAsk && <AskForm listingId={listingId} onAsked={upsert} />}

      {questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No questions yet.
          {isSeller
            ? " Buyers can ask about your listing here."
            : canAsk
              ? " Be the first to ask the seller."
              : ""}
        </p>
      ) : (
        <ul className="grid gap-3">
          {questions.map((q) => (
            <li key={q.id} className="rounded-lg border bg-card p-4">
              <p className="text-sm">
                <span className="font-medium">{q.askerName}</span>{" "}
                <span className="text-xs text-muted-foreground">
                  · {timeAgo(q.createdAt)}
                </span>
              </p>
              <p className="mt-1 text-sm">{q.question}</p>

              {q.answer ? (
                <div className="mt-3 rounded-md bg-muted/60 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Seller replied{" "}
                    {q.answeredAt ? `· ${timeAgo(q.answeredAt)}` : ""}
                  </p>
                  <p className="mt-1 text-sm">{q.answer}</p>
                </div>
              ) : isSeller ? (
                <AnswerForm
                  questionId={q.id}
                  listingId={listingId}
                  onAnswered={upsert}
                />
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  Awaiting the seller&apos;s answer.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AskForm({
  listingId,
  onAsked,
}: {
  listingId: string;
  onAsked: (q: ListingQuestion) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const res = await askQuestionAction(listingId, trimmed);
      if (res.error) return setError(res.error);
      if (res.question) {
        onAsked(res.question);
        setText("");
      }
    });
  };

  return (
    <div className="grid gap-2 rounded-lg border p-3">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Ask the seller a question…"
        rows={2}
        maxLength={1000}
      />
      <div className="flex items-center justify-between gap-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button
          size="sm"
          className="ml-auto"
          onClick={submit}
          disabled={isPending || !text.trim()}
        >
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Post question
        </Button>
      </div>
    </div>
  );
}

function AnswerForm({
  questionId,
  listingId,
  onAnswered,
}: {
  questionId: string;
  listingId: string;
  onAnswered: (q: ListingQuestion) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const res = await answerQuestionAction(questionId, listingId, trimmed);
      if (res.error) return setError(res.error);
      if (res.question) onAnswered(res.question);
    });
  };

  return (
    <div className="mt-3 grid gap-2">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Write an answer…"
        rows={2}
        maxLength={1000}
      />
      <div className="flex items-center justify-between gap-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={submit}
          disabled={isPending || !text.trim()}
        >
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Answer
        </Button>
      </div>
    </div>
  );
}
