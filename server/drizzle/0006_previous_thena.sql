CREATE TYPE "public"."kyc_document_type" AS ENUM('citizenship', 'passport', 'driver_license', 'national_id');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "seller_verifications" (
	"id" varchar PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"document_type" "kyc_document_type" NOT NULL,
	"document_path" varchar NOT NULL,
	"status" "verification_status" DEFAULT 'pending' NOT NULL,
	"rejection_reason" varchar(500),
	"reviewed_by" varchar,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "seller_verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "seller_verifications" ADD CONSTRAINT "seller_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;