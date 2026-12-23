CREATE TYPE "public"."category" AS ENUM('pengurus', 'anggota');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('draft', 'published', 'closed', 'cancelled');--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"participant_name" varchar(150) NOT NULL,
	"participant_identifier" varchar(20) NOT NULL,
	"participant_position" varchar(100),
	"attendance_status" char(1),
	"reason" text,
	"source" varchar(20),
	"submitted_at" timestamp with time zone,
	CONSTRAINT "attendance_records_session_id_participant_id_unique" UNIQUE("session_id","participant_id"),
	CONSTRAINT "status_valid" CHECK ("attendance_records"."attendance_status" IN ('H', 'I', 'S', 'A')),
	CONSTRAINT "izin_needs_reason" CHECK ("attendance_records"."attendance_status" IS DISTINCT FROM 'I' OR NULLIF(TRIM("attendance_records"."reason"), '') IS NOT NULL OR "attendance_records"."source" IS NOT DISTINCT FROM 'import')
);
--> statement-breakpoint
CREATE TABLE "attendance_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"category" "category" NOT NULL,
	"event_date" date NOT NULL,
	"opens_at" timestamp with time zone,
	"closes_at" timestamp with time zone,
	"token_hash" text,
	"status" "session_status" DEFAULT 'draft' NOT NULL,
	CONSTRAINT "attendance_sessions_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "session_window" CHECK ("attendance_sessions"."closes_at" > "attendance_sessions"."opens_at"),
	CONSTRAINT "session_complete" CHECK ("attendance_sessions"."status" IN ('closed', 'cancelled') OR ("attendance_sessions"."opens_at" IS NOT NULL AND "attendance_sessions"."closes_at" IS NOT NULL AND "attendance_sessions"."token_hash" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"attendance_record_id" uuid NOT NULL,
	"action" varchar(50) NOT NULL,
	"old_value" jsonb,
	"new_value" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"category" "category" NOT NULL,
	"nim" varchar(20),
	"member_code" varchar(20),
	"position" varchar(100),
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "participants_nim_unique" UNIQUE("nim"),
	CONSTRAINT "participants_member_code_unique" UNIQUE("member_code"),
	CONSTRAINT "participant_identity" CHECK (("participants"."category" = 'pengurus' AND "participants"."nim" IS NOT NULL AND "participants"."member_code" IS NULL) OR ("participants"."category" = 'anggota' AND "participants"."member_code" IS NOT NULL AND "participants"."nim" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_session_id_attendance_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."attendance_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_attendance_record_id_attendance_records_id_fk" FOREIGN KEY ("attendance_record_id") REFERENCES "public"."attendance_records"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attendance_records_participant_id_index" ON "attendance_records" USING btree ("participant_id");--> statement-breakpoint
CREATE INDEX "attendance_sessions_status_closes_at_index" ON "attendance_sessions" USING btree ("status","closes_at");--> statement-breakpoint
CREATE INDEX "attendance_sessions_category_event_date_index" ON "attendance_sessions" USING btree ("category","event_date");--> statement-breakpoint
CREATE INDEX "audit_logs_attendance_record_id_index" ON "audit_logs" USING btree ("attendance_record_id");--> statement-breakpoint
CREATE INDEX "audit_logs_user_id_index" ON "audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "participants_name_index" ON "participants" USING btree ("name");--> statement-breakpoint
CREATE INDEX "participants_category_is_active_index" ON "participants" USING btree ("category","is_active");