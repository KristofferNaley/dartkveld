ALTER TABLE "group" ADD COLUMN "tv_code" text;--> statement-breakpoint
-- Eksisterende grupper får hver sin tilfeldige kode: seks tegn fra alfabetet i codes-shared.ts (32 tegn, så ingen tegn er vanligere enn andre)
UPDATE "group" SET "tv_code" = (
  SELECT string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(r.bytes, i) % 32 + 1, 1), '')
  FROM (SELECT uuid_send(gen_random_uuid()) AS bytes WHERE "group"."id" IS NOT NULL) r, generate_series(0, 5) i
);--> statement-breakpoint
ALTER TABLE "group" ALTER COLUMN "tv_code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "group" ADD CONSTRAINT "group_tv_code_unique" UNIQUE("tv_code");
