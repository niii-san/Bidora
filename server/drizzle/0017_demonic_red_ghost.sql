CREATE TYPE "public"."bid_flag_reason" AS ENUM('shared_ip');--> statement-breakpoint
CREATE TYPE "public"."bid_flag_status" AS ENUM('open', 'reviewed');--> statement-breakpoint
CREATE TABLE "bid_flags" (
	"id" varchar PRIMARY KEY NOT NULL,
	"listing_id" varchar NOT NULL,
	"bidder_id" varchar NOT NULL,
	"seller_id" varchar NOT NULL,
	"reason" "bid_flag_reason" NOT NULL,
	"status" "bid_flag_status" DEFAULT 'open' NOT NULL,
	"reviewed_by" varchar,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "creator_ip_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "bid_flags" ADD CONSTRAINT "bid_flags_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_flags" ADD CONSTRAINT "bid_flags_bidder_id_users_id_fk" FOREIGN KEY ("bidder_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_flags" ADD CONSTRAINT "bid_flags_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_flags" ADD CONSTRAINT "bid_flags_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bid_flags_unique_idx" ON "bid_flags" USING btree ("listing_id","bidder_id","reason");--> statement-breakpoint
CREATE INDEX "bid_flags_status_idx" ON "bid_flags" USING btree ("status","created_at");