CREATE TABLE "favourite_ride" (
	"user_id" text NOT NULL,
	"ride_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourite_ride_user_id_ride_id_pk" PRIMARY KEY("user_id","ride_id")
);
--> statement-breakpoint
ALTER TABLE "favourite_ride" ADD CONSTRAINT "favourite_ride_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "favourite_ride" ("user_id", "ride_id")
SELECT DISTINCT "trip"."owner_id", "ride"."feed_id"::uuid
FROM "trip"
CROSS JOIN LATERAL jsonb_array_elements_text("trip"."plan" #> '{preferences,favouriteIds}') AS "picked"("id")
JOIN (VALUES
	('small-world', 'ce87a0fe-c644-475e-abb6-9727e05cebff'),
	('dumbo', '46406e4a-4a02-4d30-89bc-ef1ed63c1ff9'),
	('peter-pan', '7c5b2c2d-1082-4e5c-b155-dc492db16e6e'),
	('carousel', 'ced30c44-9b79-45de-a8c9-6347298756c1'),
	('tea-cups', 'bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de'),
	('pirates', '0d822af0-bf02-47a7-bc29-672d2fa4f7ab'),
	('big-thunder', '852d957c-382e-4afb-bb74-70c9a79055df'),
	('buzz', '03992704-698d-474b-a721-a5ac3498edb9'),
	('ratatouille', '73e1c590-ef8f-496c-bf6c-d7e7fde0c7df'),
	('crush', 'f0d4b531-e291-471b-9527-00410c2bbd65')
) AS "ride"("our_id", "feed_id") ON "ride"."our_id" = "picked"."id"
ON CONFLICT DO NOTHING;
