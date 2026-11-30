CREATE TYPE "public"."review_status" AS ENUM('pending', 'answered');--> statement-breakpoint
CREATE TABLE "inspection_review" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inspection_id" uuid NOT NULL,
	"requested_by" text NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"note" text,
	"responded_by" text,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "inspection_review_inspection_idx" ON "inspection_review" USING btree ("inspection_id");--> statement-breakpoint
CREATE INDEX "inspection_review_status_idx" ON "inspection_review" USING btree ("status","requested_at");--> statement-breakpoint
CREATE INDEX "inspection_review_requester_idx" ON "inspection_review" USING btree ("requested_by","requested_at");--> statement-breakpoint
ALTER TABLE "inspection_review" ADD CONSTRAINT "inspection_review_inspection_id_inspection_id_fk" FOREIGN KEY ("inspection_id") REFERENCES "public"."inspection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection_review" ADD CONSTRAINT "inspection_review_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection_review" ADD CONSTRAINT "inspection_review_responded_by_user_id_fk" FOREIGN KEY ("responded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
