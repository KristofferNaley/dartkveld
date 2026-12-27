ALTER TABLE "match" ADD COLUMN "start_team" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "match" ADD COLUMN "series_id" uuid;--> statement-breakpoint
ALTER TABLE "match" ADD COLUMN "leg" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "match" ADD COLUMN "legs_to_win" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "match" ADD COLUMN "previous_match_id" uuid;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_previous_match_id_match_id_fk" FOREIGN KEY ("previous_match_id") REFERENCES "public"."match"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "match_series_idx" ON "match" USING btree ("series_id");--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_previous_match_id_unique" UNIQUE("previous_match_id");