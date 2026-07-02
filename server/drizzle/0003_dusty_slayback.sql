ALTER TABLE "users" ALTER COLUMN "login_attempts" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_login_attempt_at" timestamp;