CREATE TABLE "ride_wish" (
	"user_id" text NOT NULL,
	"trip_id" uuid NOT NULL,
	"ride_id" uuid NOT NULL,
	"name" text NOT NULL,
	"day" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ride_wish_user_id_trip_id_ride_id_pk" PRIMARY KEY("user_id","trip_id","ride_id")
);
--> statement-breakpoint
ALTER TABLE "ride_wish" ADD CONSTRAINT "ride_wish_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;