import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCategoryTree } from "@/lib/listings";
import { ListingForm } from "@/components/sell/listing-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Sell an item" };

export default async function SellPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!user.sellerVerified) {
    return (
      <div className="mx-auto w-full max-w-xl">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <ShieldCheck className="size-6" aria-hidden />
            </span>
            <h1 className="text-xl font-semibold">
              Verify your identity to start selling
            </h1>
            <p className="max-w-sm text-sm text-muted-foreground">
              To keep Bidora safe, sellers verify with a government ID before
              listing. It only takes a minute — a moderator reviews it
              manually.
            </p>
            <Button asChild>
              <Link href="/settings/verification">Get verified</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const categories = await getCategoryTree();

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Sell an item
        </h1>
        <p className="mt-1 text-muted-foreground">
          Describe your item — you&apos;ll add photos and publish on the next
          step. Drafts are saved until you&apos;re ready.
        </p>
      </div>
      <ListingForm categories={categories} />
    </div>
  );
}
