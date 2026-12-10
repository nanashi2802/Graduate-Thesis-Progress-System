CREATE TYPE "app"."identity_check" AS ENUM('id_in_person', 'id_copy', 'known_to_office', 'other_verified');--> statement-breakpoint
CREATE TYPE "app"."privacy_outcome" AS ENUM('done', 'files_pending', 'auth_pending', 'refused');--> statement-breakpoint
CREATE TYPE "app"."privacy_request_kind" AS ENUM('access', 'correction', 'block', 'unblock', 'delete');--> statement-breakpoint
CREATE TABLE "app"."privacy_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "app"."privacy_request_kind" NOT NULL,
	"subject_user_id" uuid NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"received_on" date NOT NULL,
	"identity_check" "app"."identity_check" NOT NULL,
	"approval_ref" text NOT NULL,
	"outcome" "app"."privacy_outcome" NOT NULL,
	"item_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "privacy_request_approval_ref" CHECK ("app"."privacy_request"."approval_ref" ~ '^[A-Za-z0-9 ._#-]{1,40}$'),
	CONSTRAINT "privacy_request_item_count" CHECK ("app"."privacy_request"."item_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "app"."privacy_request" ADD CONSTRAINT "privacy_request_subject_user_id_app_user_id_fk" FOREIGN KEY ("subject_user_id") REFERENCES "app"."app_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."privacy_request" ADD CONSTRAINT "privacy_request_actor_user_id_app_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "app"."app_user"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- INV-35, INV-08: the privacy request log accepts INSERT only (FR-PRV-06, BR-19).
CREATE TRIGGER privacy_request_append_only BEFORE UPDATE OR DELETE ON app.privacy_request
  FOR EACH ROW EXECUTE FUNCTION app.append_only();
--> statement-breakpoint
CREATE TRIGGER privacy_request_no_truncate BEFORE TRUNCATE ON app.privacy_request
  FOR EACH STATEMENT EXECUTE FUNCTION app.append_only();
