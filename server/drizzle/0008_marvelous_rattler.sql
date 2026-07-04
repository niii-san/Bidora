CREATE TYPE "public"."listing_condition" AS ENUM('new', 'like_new', 'used_good', 'used_fair', 'for_parts');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('draft', 'pending_review', 'rejected', 'scheduled', 'active', 'ended', 'sold', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."shipping_method" AS ENUM('pickup', 'courier', 'pickup_or_courier');--> statement-breakpoint
CREATE TYPE "public"."shipping_payer" AS ENUM('buyer', 'seller');--> statement-breakpoint
CREATE TABLE "listing_images" (
	"id" varchar PRIMARY KEY NOT NULL,
	"listing_id" varchar NOT NULL,
	"image_path" varchar NOT NULL,
	"thumbnail_path" varchar NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" varchar PRIMARY KEY NOT NULL,
	"seller_id" varchar NOT NULL,
	"title" varchar(120) NOT NULL,
	"description" text,
	"category_id" varchar,
	"condition" "listing_condition",
	"starting_price" integer,
	"reserve_price" integer,
	"buy_now_price" integer,
	"current_price" integer,
	"bid_count" integer DEFAULT 0 NOT NULL,
	"status" "listing_status" DEFAULT 'draft' NOT NULL,
	"rejection_reason" varchar(500),
	"duration_hours" integer,
	"scheduled_start_at" timestamp,
	"started_at" timestamp,
	"ends_at" timestamp,
	"anti_snipe_window_secs" integer,
	"anti_snipe_extension_secs" integer,
	"location" varchar(120),
	"shipping_method" "shipping_method",
	"shipping_payer" "shipping_payer",
	"shipping_cost" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listing_images" ADD CONSTRAINT "listing_images_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;