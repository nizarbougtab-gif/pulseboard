CREATE TABLE "personal_record_corrections" (
	"id" serial PRIMARY KEY NOT NULL,
	"personalPatientId" integer NOT NULL,
	"userId" integer NOT NULL,
	"targetType" text NOT NULL,
	"targetId" integer NOT NULL,
	"correctedContent" text NOT NULL,
	"reason" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "personal_record_corrections_target_type" CHECK ("personal_record_corrections"."targetType" IN ('vitals', 'observation'))
);
--> statement-breakpoint
CREATE INDEX "personal_record_corrections_target_idx" ON "personal_record_corrections" USING btree ("userId","personalPatientId","targetType","targetId");