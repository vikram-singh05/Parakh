ALTER TABLE "inspection" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "inspection" ADD COLUMN "guest_token_hash" text;--> statement-breakpoint
CREATE INDEX "inspection_guest_token_idx" ON "inspection" USING btree ("guest_token_hash");