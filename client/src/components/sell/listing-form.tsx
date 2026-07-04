"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import {
  createListingAction,
  updateListingAction,
} from "@/lib/actions/listings";
import { initialFormState } from "@/lib/form-state";
import { CategoryNode, Listing } from "@/lib/types";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/field-error";

const DURATION_PRESETS = [
  [24, "1 day"],
  [72, "3 days"],
  [120, "5 days"],
  [168, "7 days"],
  [240, "10 days"],
  [336, "14 days"],
] as const;

const CONDITIONS = [
  ["new", "New"],
  ["like_new", "Like new"],
  ["used_good", "Used – good"],
  ["used_fair", "Used – fair"],
  ["for_parts", "For parts"],
] as const;

const SELECT_CLASS =
  "border-input h-10 w-full rounded-md border bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

function flattenCategories(
  nodes: CategoryNode[],
  depth = 0
): { id: string; label: string }[] {
  return nodes.flatMap((node) => [
    { id: node.id, label: `${"  ".repeat(depth)}${node.name}` },
    ...flattenCategories(node.children, depth + 1),
  ]);
}

/** Converts an ISO date to a datetime-local input value in local time. */
function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ListingForm({
  categories,
  listing,
}: {
  categories: CategoryNode[];
  listing?: Listing;
}) {
  const isEdit = listing !== undefined;
  const [state, formAction, isPending] = useActionState(
    isEdit ? updateListingAction : createListingAction,
    initialFormState
  );

  const value = (name: string, fallback: string) =>
    state.values[name] !== undefined && state.values[name] !== ""
      ? state.values[name]
      : fallback;

  const presetHours = DURATION_PRESETS.map(([hours]) => Number(hours));
  const initialDuration = value(
    "durationHours",
    String(listing?.durationHours ?? 168)
  );
  const [customDuration, setCustomDuration] = useState(
    !presetHours.includes(Number(initialDuration))
  );
  const [scheduleLater, setScheduleLater] = useState(
    value("scheduleMode", listing?.scheduledStartAt ? "later" : "now") ===
      "later"
  );
  const [antiSnipe, setAntiSnipe] = useState(
    value(
      "antiSnipe",
      listing?.antiSnipeWindowSecs !== null &&
        listing?.antiSnipeWindowSecs !== undefined
        ? "on"
        : ""
    ) === "on"
  );
  const [shippingMethod, setShippingMethod] = useState(
    value("shippingMethod", listing?.shippingMethod ?? "")
  );

  const categoryOptions = flattenCategories(categories);

  return (
    <form action={formAction} className="grid gap-6">
      {isEdit && <input type="hidden" name="listingId" value={listing.id} />}

      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}
      {state.success && (
        <Alert className="border-primary/30 text-primary">
          <CheckCircle2 aria-hidden />
          <AlertTitle>{state.success}</AlertTitle>
        </Alert>
      )}

      <div className="grid gap-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          placeholder="e.g. Vintage Leica M3 rangefinder, 1955"
          maxLength={120}
          defaultValue={value("title", listing?.title ?? "")}
          aria-invalid={!!state.fieldErrors.title}
          aria-describedby="title-error"
        />
        <FieldError id="title-error" message={state.fieldErrors.title} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Label htmlFor="categoryId">Category</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={value("categoryId", listing?.category?.id ?? "")}
            className={SELECT_CLASS}
            aria-invalid={!!state.fieldErrors.categoryId}
          >
            <option value="">Pick a category…</option>
            {categoryOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError
            id="categoryId-error"
            message={state.fieldErrors.categoryId}
          />
        </div>

        <div className="grid content-start gap-2">
          <Label htmlFor="condition">Condition</Label>
          <select
            id="condition"
            name="condition"
            defaultValue={value("condition", listing?.condition ?? "")}
            className={SELECT_CLASS}
            aria-invalid={!!state.fieldErrors.condition}
          >
            <option value="">Pick a condition…</option>
            {CONDITIONS.map(([conditionValue, label]) => (
              <option key={conditionValue} value={conditionValue}>
                {label}
              </option>
            ))}
          </select>
          <FieldError
            id="condition-error"
            message={state.fieldErrors.condition}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={6}
          placeholder="Condition details, history, what's included, flaws…"
          defaultValue={value("description", listing?.description ?? "")}
          aria-invalid={!!state.fieldErrors.description}
          aria-describedby="description-error"
        />
        <FieldError
          id="description-error"
          message={state.fieldErrors.description}
        />
      </div>

      <fieldset className="grid gap-5 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Pricing (Rs)</legend>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="grid content-start gap-2">
            <Label htmlFor="startingPrice">Starting price</Label>
            <Input
              id="startingPrice"
              name="startingPrice"
              type="number"
              min={10}
              placeholder="1000"
              defaultValue={value(
                "startingPrice",
                listing?.startingPrice?.toString() ?? ""
              )}
              aria-invalid={!!state.fieldErrors.startingPrice}
            />
            <FieldError
              id="startingPrice-error"
              message={state.fieldErrors.startingPrice}
            />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="reservePrice">
              Reserve{" "}
              <span className="font-normal text-muted-foreground">
                (optional, hidden)
              </span>
            </Label>
            <Input
              id="reservePrice"
              name="reservePrice"
              type="number"
              min={10}
              placeholder="No reserve"
              defaultValue={value(
                "reservePrice",
                listing?.reservePrice?.toString() ?? ""
              )}
              aria-invalid={!!state.fieldErrors.reservePrice}
            />
            <FieldError
              id="reservePrice-error"
              message={state.fieldErrors.reservePrice}
            />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="buyNowPrice">
              Buy-Now{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id="buyNowPrice"
              name="buyNowPrice"
              type="number"
              min={10}
              placeholder="No Buy-Now"
              defaultValue={value(
                "buyNowPrice",
                listing?.buyNowPrice?.toString() ?? ""
              )}
              aria-invalid={!!state.fieldErrors.buyNowPrice}
            />
            <FieldError
              id="buyNowPrice-error"
              message={state.fieldErrors.buyNowPrice}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-5 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Timing</legend>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="durationSelect">Auction duration</Label>
            <select
              id="durationSelect"
              className={SELECT_CLASS}
              value={customDuration ? "custom" : initialDuration}
              onChange={(event) => {
                setCustomDuration(event.target.value === "custom");
              }}
              name={customDuration ? undefined : "durationHours"}
            >
              {DURATION_PRESETS.map(([hours, label]) => (
                <option key={hours} value={hours}>
                  {label}
                </option>
              ))}
              <option value="custom">Custom…</option>
            </select>
            {customDuration && (
              <Input
                name="durationHours"
                type="number"
                min={1}
                max={336}
                placeholder="Hours (1–336)"
                defaultValue={initialDuration}
              />
            )}
            <FieldError
              id="durationHours-error"
              message={state.fieldErrors.durationHours}
            />
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor="scheduleMode">Start</Label>
            <select
              id="scheduleMode"
              name="scheduleMode"
              className={SELECT_CLASS}
              value={scheduleLater ? "later" : "now"}
              onChange={(event) =>
                setScheduleLater(event.target.value === "later")
              }
            >
              <option value="now">Start immediately on publish</option>
              <option value="later">Schedule a start time</option>
            </select>
            {scheduleLater && (
              <Input
                name="scheduledStartAt"
                type="datetime-local"
                defaultValue={value(
                  "scheduledStartAt",
                  toLocalInputValue(listing?.scheduledStartAt)
                )}
                aria-invalid={!!state.fieldErrors.scheduledStartAt}
              />
            )}
            <FieldError
              id="scheduledStartAt-error"
              message={state.fieldErrors.scheduledStartAt}
            />
          </div>
        </div>

        <div className="grid gap-3">
          <div className="flex items-center gap-3">
            <Switch
              id="antiSnipe"
              name="antiSnipe"
              checked={antiSnipe}
              onCheckedChange={setAntiSnipe}
            />
            <Label htmlFor="antiSnipe" className="font-normal">
              Anti-sniping — late bids extend the auction
            </Label>
          </div>
          {antiSnipe && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="antiSnipeWindowSecs">
                  Trigger window (last…)
                </Label>
                <select
                  id="antiSnipeWindowSecs"
                  name="antiSnipeWindowSecs"
                  className={SELECT_CLASS}
                  defaultValue={value(
                    "antiSnipeWindowSecs",
                    String(listing?.antiSnipeWindowSecs ?? 120)
                  )}
                >
                  <option value="60">1 minute</option>
                  <option value="120">2 minutes</option>
                  <option value="300">5 minutes</option>
                  <option value="600">10 minutes</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="antiSnipeExtensionSecs">Extend by</Label>
                <select
                  id="antiSnipeExtensionSecs"
                  name="antiSnipeExtensionSecs"
                  className={SELECT_CLASS}
                  defaultValue={value(
                    "antiSnipeExtensionSecs",
                    String(listing?.antiSnipeExtensionSecs ?? 120)
                  )}
                >
                  <option value="60">1 minute</option>
                  <option value="120">2 minutes</option>
                  <option value="300">5 minutes</option>
                  <option value="600">10 minutes</option>
                </select>
              </div>
            </div>
          )}
          <FieldError
            id="antiSnipeWindowSecs-error"
            message={state.fieldErrors.antiSnipeWindowSecs}
          />
        </div>
      </fieldset>

      <fieldset className="grid gap-5 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">
          Location & delivery
        </legend>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="location">Item location</Label>
            <Input
              id="location"
              name="location"
              placeholder="Kathmandu"
              maxLength={120}
              defaultValue={value("location", listing?.location ?? "")}
              aria-invalid={!!state.fieldErrors.location}
            />
            <FieldError
              id="location-error"
              message={state.fieldErrors.location}
            />
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor="shippingMethod">Delivery</Label>
            <select
              id="shippingMethod"
              name="shippingMethod"
              className={SELECT_CLASS}
              value={shippingMethod}
              onChange={(event) => setShippingMethod(event.target.value)}
              aria-invalid={!!state.fieldErrors.shippingMethod}
            >
              <option value="">Pick a delivery option…</option>
              <option value="pickup">Pickup only</option>
              <option value="courier">Courier only</option>
              <option value="pickup_or_courier">Pickup or courier</option>
            </select>
            <FieldError
              id="shippingMethod-error"
              message={state.fieldErrors.shippingMethod}
            />
          </div>
        </div>

        {shippingMethod && shippingMethod !== "pickup" && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid content-start gap-2">
              <Label htmlFor="shippingPayer">Courier cost paid by</Label>
              <select
                id="shippingPayer"
                name="shippingPayer"
                className={SELECT_CLASS}
                defaultValue={value(
                  "shippingPayer",
                  listing?.shippingPayer ?? "buyer"
                )}
                aria-invalid={!!state.fieldErrors.shippingPayer}
              >
                <option value="buyer">Buyer</option>
                <option value="seller">Seller</option>
              </select>
              <FieldError
                id="shippingPayer-error"
                message={state.fieldErrors.shippingPayer}
              />
            </div>
            <div className="grid content-start gap-2">
              <Label htmlFor="shippingCost">
                Estimated courier cost (Rs){" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="shippingCost"
                name="shippingCost"
                type="number"
                min={0}
                placeholder="500"
                defaultValue={value(
                  "shippingCost",
                  listing?.shippingCost?.toString() ?? ""
                )}
                aria-invalid={!!state.fieldErrors.shippingCost}
              />
              <FieldError
                id="shippingCost-error"
                message={state.fieldErrors.shippingCost}
              />
            </div>
          </div>
        )}
      </fieldset>

      <div>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isPending
            ? "Saving…"
            : isEdit
              ? "Save changes"
              : "Save & continue to photos"}
        </Button>
      </div>
    </form>
  );
}
