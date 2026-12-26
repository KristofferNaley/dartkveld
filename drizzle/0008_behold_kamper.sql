ALTER TABLE "match" DROP CONSTRAINT "match_owner_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "match" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;