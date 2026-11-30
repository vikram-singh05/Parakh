-- pgvector must exist before the vector columns and the HNSW index.
CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TYPE "public"."band" AS ENUM('consistent', 'mixed', 'inconsistent', 'inconclusive');--> statement-breakpoint
CREATE TYPE "public"."confidence" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."image_angle" AS ENUM('overall', 'macro', 'reverse', 'border', 'label');--> statement-breakpoint
CREATE TYPE "public"."indicator_verdict" AS ENUM('supports', 'neutral', 'concern', 'not_assessable');--> statement-breakpoint
CREATE TYPE "public"."inspection_status" AS ENUM('queued', 'analysing', 'complete', 'failed');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('own_photo', 'museum_open_access', 'wikimedia', 'written_permission');--> statement-breakpoint
CREATE TYPE "public"."specimen_status" AS ENUM('draft', 'verified', 'retired');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('unverified', 'verified');--> statement-breakpoint
CREATE TABLE "craft" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"summary" text NOT NULL,
	"description" text NOT NULL,
	"state" text,
	"district" text,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "craft_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "feature" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"craft_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"photo_guidance" text NOT NULL,
	"weight" numeric(3, 2) DEFAULT '1.00' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gi_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"craft_id" uuid NOT NULL,
	"gi_number" text,
	"registration_year" integer,
	"applicant" text,
	"goods_class" text,
	"status" text,
	"source_url" text,
	"source_title" text,
	"verified_at" timestamp with time zone,
	"verified_by" text,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gi_record_craft_id_unique" UNIQUE("craft_id"),
	CONSTRAINT "gi_record_publishable" CHECK (not "gi_record"."is_published" or ("gi_record"."source_url" is not null and "gi_record"."verified_at" is not null)),
	CONSTRAINT "gi_record_published_verified" CHECK (not "gi_record"."is_published" or "gi_record"."verification_status" = 'verified')
);
--> statement-breakpoint
CREATE TABLE "odop_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"craft_id" uuid NOT NULL,
	"state" text NOT NULL,
	"district" text NOT NULL,
	"product_name" text NOT NULL,
	"source_url" text NOT NULL,
	"source_title" text,
	"verified_at" timestamp with time zone NOT NULL,
	"verified_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "odop_record_craft_id_unique" UNIQUE("craft_id")
);
--> statement-breakpoint
CREATE TABLE "reference_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"specimen_id" uuid NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"byte_size" integer NOT NULL,
	"angle" "image_angle" NOT NULL,
	"alt_text" text NOT NULL,
	"checksum" text NOT NULL,
	"embedding" vector(512) NOT NULL,
	"embedding_model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reference_image_storage_path_unique" UNIQUE("storage_path")
);
--> statement-breakpoint
CREATE TABLE "specimen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"craft_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"maker" text,
	"workshop" text,
	"place" text,
	"period" text,
	"materials" text,
	"technique" text,
	"dimensions" text,
	"provenance_note" text NOT NULL,
	"licence" text NOT NULL,
	"licence_url" text,
	"credit_line" text NOT NULL,
	"source_url" text,
	"source_type" "source_type" NOT NULL,
	"status" "specimen_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"verified_by" text,
	"verified_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specimen_verified_provenance" CHECK ("specimen"."status" <> 'verified' or ("specimen"."verified_by" is not null and "specimen"."verified_at" is not null and length(trim("specimen"."licence")) > 0 and length(trim("specimen"."credit_line")) > 0))
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indicator_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inspection_id" uuid NOT NULL,
	"feature_id" uuid NOT NULL,
	"verdict" "indicator_verdict" NOT NULL,
	"confidence" "confidence" NOT NULL,
	"observation" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inspection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"craft_id" uuid,
	"status" "inspection_status" DEFAULT 'queued' NOT NULL,
	"band" "band",
	"band_confidence" "confidence",
	"band_reason" text,
	"best_similarity" numeric(5, 4),
	"runner_up_similarity" numeric(5, 4),
	"craft_margin" numeric(5, 4),
	"coverage" numeric(4, 3),
	"weighted_score" numeric(5, 4),
	"scoring_config_version" text NOT NULL,
	"embedding_model" text NOT NULL,
	"vision_model" text,
	"ip_hash" text,
	"share_token" text,
	"share_enabled" boolean DEFAULT false NOT NULL,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "inspection_share_token_unique" UNIQUE("share_token")
);
--> statement-breakpoint
CREATE TABLE "inspection_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inspection_id" uuid NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"byte_size" integer NOT NULL,
	"angle" "image_angle" NOT NULL,
	"blur_score" numeric(8, 4),
	"brightness" numeric(6, 3),
	"glare_score" numeric(6, 3),
	"quality_passed" boolean NOT NULL,
	"embedding" vector(512),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inspection_image_storage_path_unique" UNIQUE("storage_path")
);
--> statement-breakpoint
CREATE TABLE "inspection_match" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inspection_id" uuid NOT NULL,
	"reference_image_id" uuid NOT NULL,
	"similarity" numeric(5, 4) NOT NULL,
	"rank" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feature" ADD CONSTRAINT "feature_craft_id_craft_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gi_record" ADD CONSTRAINT "gi_record_craft_id_craft_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "odop_record" ADD CONSTRAINT "odop_record_craft_id_craft_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reference_image" ADD CONSTRAINT "reference_image_specimen_id_specimen_id_fk" FOREIGN KEY ("specimen_id") REFERENCES "public"."specimen"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "specimen" ADD CONSTRAINT "specimen_craft_id_craft_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicator_result" ADD CONSTRAINT "indicator_result_inspection_id_inspection_id_fk" FOREIGN KEY ("inspection_id") REFERENCES "public"."inspection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicator_result" ADD CONSTRAINT "indicator_result_feature_id_feature_id_fk" FOREIGN KEY ("feature_id") REFERENCES "public"."feature"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection" ADD CONSTRAINT "inspection_craft_id_craft_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection_image" ADD CONSTRAINT "inspection_image_inspection_id_inspection_id_fk" FOREIGN KEY ("inspection_id") REFERENCES "public"."inspection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection_match" ADD CONSTRAINT "inspection_match_inspection_id_inspection_id_fk" FOREIGN KEY ("inspection_id") REFERENCES "public"."inspection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inspection_match" ADD CONSTRAINT "inspection_match_reference_image_id_reference_image_id_fk" FOREIGN KEY ("reference_image_id") REFERENCES "public"."reference_image"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "feature_craft_slug_idx" ON "feature" USING btree ("craft_id","slug");--> statement-breakpoint
CREATE INDEX "feature_craft_order_idx" ON "feature" USING btree ("craft_id","display_order");--> statement-breakpoint
CREATE INDEX "gi_record_public_idx" ON "gi_record" USING btree ("is_published","verification_status");--> statement-breakpoint
CREATE INDEX "reference_image_embedding_idx" ON "reference_image" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "reference_image_specimen_idx" ON "reference_image" USING btree ("specimen_id");--> statement-breakpoint
CREATE INDEX "specimen_craft_status_idx" ON "specimen" USING btree ("craft_id","status");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "indicator_result_unique_idx" ON "indicator_result" USING btree ("inspection_id","feature_id");--> statement-breakpoint
CREATE INDEX "indicator_result_feature_idx" ON "indicator_result" USING btree ("feature_id");--> statement-breakpoint
CREATE INDEX "inspection_user_created_idx" ON "inspection" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "inspection_craft_idx" ON "inspection" USING btree ("craft_id");--> statement-breakpoint
CREATE INDEX "inspection_image_inspection_idx" ON "inspection_image" USING btree ("inspection_id");--> statement-breakpoint
CREATE UNIQUE INDEX "inspection_match_unique_idx" ON "inspection_match" USING btree ("inspection_id","reference_image_id");--> statement-breakpoint
CREATE INDEX "inspection_match_reference_idx" ON "inspection_match" USING btree ("reference_image_id");