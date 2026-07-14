ALTER TYPE "public"."wallet_transaction_type" ADD VALUE 'platform_fee';--> statement-breakpoint
ALTER TABLE "platform_settings" ADD COLUMN "platform_fee_percent" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD COLUMN "default_anti_snipe_window_secs" integer;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD COLUMN "default_anti_snipe_extension_secs" integer;