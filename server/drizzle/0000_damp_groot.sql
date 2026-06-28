CREATE TABLE "users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"full_name" varchar NOT NULL,
	"phone_number" integer NOT NULL,
	"email_address" varchar NOT NULL,
	"is_email_verified" boolean DEFAULT false,
	"password" varchar NOT NULL
);
