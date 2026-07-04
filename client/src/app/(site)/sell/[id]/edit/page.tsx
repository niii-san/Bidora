import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCategoryTree, getListing } from "@/lib/listings";
import { ListingForm } from "@/components/sell/listing-form";
import { DescriptionForm } from "@/components/sell/description-form";
import { ImageManager } from "@/components/sell/image-manager";
import { PublishCard } from "@/components/sell/publish-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Edit listing" };

const FROZEN_STATUSES = ["ended", "sold", "cancelled"];

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, listing] = await Promise.all([getCurrentUser(), getListing(id)]);
  if (!user) redirect("/login");
  if (!listing || listing.seller.id !== user.id) notFound();

  const categories = await getCategoryTree();
  const hasBids = listing.bidCount > 0;
  const frozen = FROZEN_STATUSES.includes(listing.status);

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {listing.title}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Manage your listing — photos, details and publishing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Publishing</CardTitle>
        </CardHeader>
        <CardContent>
          <PublishCard listing={listing} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Photos</CardTitle>
          <CardDescription>
            1–8 photos. The first photo is the cover buyers see when
            browsing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ImageManager listing={listing} locked={hasBids || frozen} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          {frozen ? (
            <p className="text-sm text-muted-foreground">
              This listing is {listing.status} and can no longer be edited.
            </p>
          ) : hasBids ? (
            <DescriptionForm listing={listing} />
          ) : (
            <ListingForm categories={categories} listing={listing} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
