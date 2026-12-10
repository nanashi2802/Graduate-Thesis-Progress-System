ALTER TYPE "app"."event_code" ADD VALUE 'D1' BEFORE 'E1';--> statement-breakpoint
CREATE TABLE "app"."blank_form" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_code" "app"."form_code" NOT NULL,
	"file_key" text NOT NULL,
	"sha256" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"mime_type" text NOT NULL,
	"uploaded_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blank_form_file_key_unique" UNIQUE("file_key")
);
--> statement-breakpoint
ALTER TABLE "app"."blank_form" ADD CONSTRAINT "blank_form_uploaded_by_user_id_app_user_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "app"."app_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Issue #139, INV-08, BR-19: a blank form row is never changed or deleted. The newest row is the live file.
CREATE TRIGGER blank_form_append_only BEFORE UPDATE OR DELETE ON app.blank_form
  FOR EACH ROW EXECUTE FUNCTION app.append_only();
--> statement-breakpoint
CREATE TRIGGER blank_form_no_truncate BEFORE TRUNCATE ON app.blank_form
  FOR EACH STATEMENT EXECUTE FUNCTION app.append_only();
