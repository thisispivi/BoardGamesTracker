CREATE TABLE "profile_pictures" (
	"user_id" text PRIMARY KEY NOT NULL,
	"checksum" text NOT NULL,
	"data" "bytea" NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_pictures_checksum_check" CHECK ("profile_pictures"."checksum" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "profile_pictures_mime_type_check" CHECK ("profile_pictures"."mime_type" in ('image/jpeg', 'image/png', 'image/webp')),
	CONSTRAINT "profile_pictures_size_check" CHECK ("profile_pictures"."size" > 0 and "profile_pictures"."size" <= 1048576 and octet_length("profile_pictures"."data") = "profile_pictures"."size")
);
--> statement-breakpoint
ALTER TABLE "profile_pictures" ADD CONSTRAINT "profile_pictures_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;