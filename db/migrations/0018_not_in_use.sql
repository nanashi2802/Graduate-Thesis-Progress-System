CREATE TYPE "app"."not_in_use_reason" AS ENUM('privacy_block', 'retention');--> statement-breakpoint
ALTER TABLE "app"."app_user" ADD COLUMN "not_in_use_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."app_user" ADD COLUMN "not_in_use_reason" "app"."not_in_use_reason";--> statement-breakpoint
ALTER TABLE "app"."app_user" ADD COLUMN "anonymized_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."app_user" ADD CONSTRAINT "app_user_not_in_use_pair" CHECK (("app"."app_user"."not_in_use_at" is null) = ("app"."app_user"."not_in_use_reason" is null));