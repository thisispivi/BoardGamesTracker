ALTER TABLE "user" ADD COLUMN "expansions_open" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "locale" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "theme" text;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_locale_check" CHECK ("user"."locale" in ('en', 'it'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_theme_check" CHECK ("user"."theme" in ('light', 'dark', 'system'));