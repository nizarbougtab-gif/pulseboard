import { pgTable, serial, text, integer, boolean, timestamp, real, index, uniqueIndex, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const now = () => sql`now()`;

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  emailVerified: boolean("emailVerified").default(false).notNull(),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  sessionVersion: integer("sessionVersion").default(0).notNull(),
  passwordHash: text("passwordHash"),
  loginMethod: text("loginMethod"),
  role: text("role").$type<"user" | "admin">().default("user").notNull(),
  medicalRole: text("medicalRole").$type<"externe" | "interne" | "resident" | "medecin">().default("interne"),
  medicalRoleVerified: boolean("medicalRoleVerified").default(false).notNull(),
  medicalRoleVerifiedById: integer("medicalRoleVerifiedById"),
  medicalRoleVerifiedAt: timestamp("medicalRoleVerifiedAt"),
  hospitalId: integer("hospitalId"),
  termsAcceptedAt: timestamp("termsAcceptedAt"),
  privacyAcceptedAt: timestamp("privacyAcceptedAt"),
  deletionRequestedAt: timestamp("deletionRequestedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique(),
  plan: text("plan").$type<"free" | "carnet_pro" | "hall_carnet">().default("free").notNull(),
  status: text("subscriptionStatus").$type<"inactive" | "active" | "past_due" | "canceled">().default("inactive").notNull(),
  billingCycle: text("billingCycle").$type<"monthly" | "annual">().default("monthly").notNull(),
  provider: text("provider").default("manual").notNull(),
  providerCustomerId: text("providerCustomerId"),
  providerSubscriptionId: text("providerSubscriptionId"),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  reference: text("reference").notNull().unique(),
  plan: text("plan").$type<"carnet_pro" | "hall_carnet">().notNull(),
  billingCycle: text("billingCycle").$type<"monthly" | "annual">().default("monthly").notNull(),
  amountFcfa: integer("amountFcfa").notNull(),
  provider: text("provider").default("wave").notNull(),
  status: text("paymentStatus").$type<"pending" | "paid" | "failed" | "refunded">().default("pending").notNull(),
  providerTransactionId: text("providerTransactionId"),
  paidAt: timestamp("paidAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("payments_user").using("btree", table.userId.asc().nullsLast().op("int4_ops"), table.createdAt.asc().nullsLast().op("int4_ops")),
]);

export const hallWaitlist = pgTable("hall_waitlist", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  medicalRole: text("medicalRole").$type<"externe" | "interne" | "resident" | "medecin">().notNull(),
  hospitalName: text("hospitalName").notNull(),
  serviceName: text("serviceName").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const accountTokens = pgTable("account_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  kind: text("tokenKind").$type<"password_reset" | "email_verification">().notNull(),
  tokenHash: text("tokenHash").notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("account_tokens_lookup").using("btree", table.tokenHash.asc().nullsLast().op("text_ops"), table.kind.asc().nullsLast().op("text_ops")),
]);

export const securityEvents = pgTable("security_events", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  eventType: text("eventType").notNull(),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// HMAC'd email keys keep lockout state durable without storing another copy of an email address.
export const loginAttempts = pgTable("login_attempts", {
  emailHash: text("email_hash").primaryKey(),
  attempts: integer("attempts").default(0).notNull(),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }).defaultNow().notNull(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("login_attempts_updated_at_idx").using("btree", table.updatedAt.asc().nullsLast().op("timestamptz_ops")),
]);

export const betaFeedback = pgTable("beta_feedback", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  category: text("category").$type<"bug" | "idee" | "facilite" | "autre">().notNull(),
  rating: integer("rating").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  check("beta_feedback_rating_range", sql`(rating >= 1) AND (rating <= 5)`),
]);

export const medicalRoleChangeRequests = pgTable("medical_role_change_requests", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  currentRole: text("currentRole").$type<"externe" | "interne" | "resident" | "medecin">().notNull(),
  requestedRole: text("requestedRole").$type<"externe" | "interne" | "resident" | "medecin">().notNull(),
  reason: text("reason").notNull(),
  status: text("requestStatus").$type<"pending" | "approved" | "rejected" | "canceled">().default("pending").notNull(),
  resolvedById: integer("resolvedById"),
  resolutionNote: text("resolutionNote"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("medical_role_change_user_status").using("btree", table.userId.asc().nullsLast().op("text_ops"), table.status.asc().nullsLast().op("text_ops"), table.createdAt.asc().nullsLast().op("int4_ops")),
]);

export const medicalRoleReviews = pgTable("medical_role_reviews", {
  id: serial("id").primaryKey(),
  targetUserId: integer("targetUserId").notNull(),
  reviewerId: integer("reviewerId").notNull(),
  serviceId: integer("serviceId").notNull(),
  requestId: integer("requestId"),
  kind: text("reviewKind").$type<"initial_verification" | "role_change">().notNull(),
  decision: text("reviewDecision").$type<"approved" | "rejected">().notNull(),
  reviewerMedicalRole: text("reviewerMedicalRole").$type<"resident" | "medecin">().notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("medical_role_reviews_target").using("btree", table.targetUserId.asc().nullsLast().op("text_ops"), table.kind.asc().nullsLast().op("text_ops"), table.serviceId.asc().nullsLast().op("int4_ops"), table.requestId.asc().nullsLast().op("text_ops")),
  uniqueIndex("medical_role_reviews_unique_reviewer").using("btree", sql`targetUserId`, sql`reviewerId`, sql`serviceId`, sql`reviewKind`, sql`COALESCE("requestId", 0)`),
]);

export const hospitals = pgTable("hospitals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull().default("Dakar"),
  address: text("address"),
  phone: text("phone"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  hospitalId: integer("hospitalId").notNull(),
  createdById: integer("createdById").notNull(),
  totalBeds: integer("totalBeds").default(20),
  description: text("description"),
  code: text("code").unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const joinRequests = pgTable("join_requests", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  userId: integer("userId").notNull(),
  status: text("status").$type<"pending" | "approved" | "rejected">().default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
  resolvedById: integer("resolvedById"),
});

export const serviceMembers = pgTable("service_members", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  userId: integer("userId").notNull(),
  role: text("memberRole").$type<"chef" | "senior" | "junior" | "stagiaire">().default("junior"),
  provisional: boolean("provisional").default(false).notNull(),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
});

export const serviceInvitations = pgTable("service_invitations", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  tokenHash: text("tokenHash").notNull().unique(),
  createdById: integer("createdById").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  maxUses: integer("maxUses").default(20).notNull(),
  usedCount: integer("usedCount").default(0).notNull(),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("service_invitations_service").using("btree", table.serviceId.asc().nullsLast().op("int4_ops"), table.expiresAt.asc().nullsLast().op("int4_ops")),
]);

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  firstName: text("firstName").notNull(),
  lastName: text("lastName").notNull(),
  dateOfBirth: text("dateOfBirth"),
  gender: text("gender").$type<"M" | "F">().default("M"),
  profession: text("profession"),
  address: text("address"),
  phone: text("phone"),
  emergencyContact: text("emergencyContact"),
  serviceId: integer("serviceId").notNull(),
  bedNumber: integer("bedNumber"),
  status: text("status").$type<"stable" | "modere" | "critique">().default("stable").notNull(),
  admissionDate: timestamp("admissionDate").defaultNow().notNull(),
  expectedDischarge: text("expectedDischarge"),
  actualDischarge: text("actualDischarge"),
  dischargeDisposition: text("dischargeDisposition").$type<"sortie" | "refere">(),
  referralDestination: text("referralDestination"),
  referralReason: text("referralReason"),
  referralDate: timestamp("referralDate"),
  diagnosis: text("diagnosis"),
  allergies: text("allergies"),
  antecedents: text("antecedents"),
  notes: text("notes"),
  dpsCompleted: boolean("dpsCompleted").default(false),
  createdById: integer("createdById").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const patientTasks = pgTable("patient_tasks", {
  id: serial("id").primaryKey(),
  patientId: integer("patientId").notNull(),
  serviceId: integer("serviceId").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").$type<"low" | "medium" | "high" | "urgent">().default("medium"),
  status: text("taskStatus").$type<"pending" | "in_progress" | "completed" | "overdue">().default("pending"),
  dueDate: text("dueDate"),
  assignedToId: integer("assignedToId"),
  completedAt: text("completedAt"),
  createdById: integer("createdById").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  patientId: integer("patientId"),
  type: text("alertType").$type<"dps_missing" | "no_bed" | "task_overdue" | "critical_patient">().notNull(),
  message: text("message").notNull(),
  resolved: boolean("resolved").default(false),
  resolvedAt: text("resolvedAt"),
  resolvedById: integer("resolvedById"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const serviceMessages = pgTable("service_messages", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  userId: integer("userId").notNull(),
  channel: text("channel").$type<"alertes" | "releve" | "equipe">().default("equipe"),
  patientId: integer("patientId"),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const activityLog = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  patientId: integer("patientId"),
  userId: integer("userId").notNull(),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Décisions à fort impact préparées par un étudiant/interne puis validées
// par un résident ou un médecin du même service.
export const careDecisionProposals = pgTable("care_decision_proposals", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  subjectType: text("subjectType").$type<"patient" | "consultation">().notNull(),
  subjectId: integer("subjectId").notNull(),
  decisionType: text("decisionType").$type<"sortie" | "refere" | "hospitalise">().notNull(),
  destination: text("destination"),
  reason: text("reason"),
  bedNumber: integer("bedNumber"),
  patientStatus: text("patientStatus").$type<"stable" | "modere" | "critique">(),
  urgency: text("urgency").$type<"normal" | "urgent">().default("normal").notNull(),
  assignedReviewerId: integer("assignedReviewerId"),
  status: text("proposalStatus").$type<"pending" | "approved" | "rejected">().default("pending").notNull(),
  proposedById: integer("proposedById").notNull(),
  reviewedById: integer("reviewedById"),
  reviewNote: text("reviewNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
}, (table) => [
  index("care_decision_service_status_idx").using("btree", table.serviceId.asc().nullsLast().op("int4_ops"), table.status.asc().nullsLast().op("int4_ops")),
]);

export const releves = pgTable("releves", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  generatedById: integer("generatedById").notNull(),
  content: text("content").notNull(),
  pdfUrl: text("pdfUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const consultations = pgTable("consultations", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  patientFirstName: text("patientFirstName").notNull(),
  patientLastName: text("patientLastName").notNull(),
  patientDateOfBirth: text("patientDateOfBirth"),
  patientGender: text("patientGender").$type<"M" | "F">(),
  patientProfession: text("patientProfession"),
  patientAddress: text("patientAddress"),
  patientPhone: text("patientPhone"),
  patientEmergencyContact: text("patientEmergencyContact"),
  motif: text("motif").notNull(),
  status: text("consultStatus").$type<"en_attente" | "vu" | "reporte">().default("en_attente").notNull(),
  notes: text("notes"),
  rapport: text("rapport"),
  examensPara: text("examensPara"),
  rendezVous: timestamp("rendezVous"),
  disposition: text("disposition").$type<"hospitalise" | "refere" | "sortie">(),
  linkedPatientId: integer("linkedPatientId"),
  referralDestination: text("referralDestination"),
  referralReason: text("referralReason"),
  closedAt: timestamp("closedAt"),
  createdById: integer("createdById").notNull(),
  consultDate: timestamp("consultDate").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const clinicalNotes = pgTable("clinical_notes", {
  id: serial("id").primaryKey(),
  patientId: integer("patientId").notNull(),
  serviceId: integer("serviceId").notNull(),
  type: text("noteType").$type<"dar" | "soap" | "libre">().default("dar").notNull(),
  content: text("content").notNull(),
  createdById: integer("createdById").notNull(),
  supersedesNoteId: integer("supersedesNoteId"),
  correctionReason: text("correctionReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const guards = pgTable("guards", {
  id: serial("id").primaryKey(),
  serviceId: integer("serviceId").notNull(),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  supervisorId: integer("supervisorId"),
  status: text("guardStatus").$type<"scheduled" | "active" | "ended">().default("scheduled").notNull(),
  summary: text("summary"),
  createdById: integer("createdById").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const guardMembers = pgTable("guard_members", {
  id: serial("id").primaryKey(),
  guardId: integer("guardId").notNull(),
  userId: integer("userId").notNull(),
  dutyRole: text("dutyRole").$type<"student" | "clinician" | "supervisor">().default("student").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const guardAssignments = pgTable("guard_assignments", {
  id: serial("id").primaryKey(),
  guardId: integer("guardId").notNull(),
  patientId: integer("patientId").notNull(),
  assignedToId: integer("assignedToId").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const vitalSigns = pgTable("vital_signs", {
  id: serial("id").primaryKey(),
  patientId: integer("patientId").notNull(),
  serviceId: integer("serviceId").notNull(),
  temperature: text("temperature"),
  bloodPressure: text("bloodPressure"),
  heartRate: text("heartRate"),
  respiratoryRate: text("respiratoryRate"),
  oxygenSaturation: text("oxygenSaturation"),
  gcs: text("gcs"),
  pain: text("pain"),
  notes: text("notes"),
  recordedById: integer("recordedById").notNull(),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export const observations = pgTable("observations", {
  id: serial("id").primaryKey(),
  patientId: integer("patientId"),
  consultationId: integer("consultationId"),
  serviceId: integer("serviceId").notNull(),
  content: text("content").notNull(),
  category: text("obsCategory").$type<"clinique" | "infirmier" | "evolution" | "autre">().default("clinique"),
  createdById: integer("createdById").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("observations_consultation_created").using("btree", table.consultationId.asc().nullsLast().op("timestamp_ops"), table.createdAt.asc().nullsLast().op("int4_ops")),
  index("observations_patient_created").using("btree", table.patientId.asc().nullsLast().op("int4_ops"), table.createdAt.asc().nullsLast().op("timestamp_ops")),
]);

export const rotations = pgTable("rotations", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  serviceId: integer("serviceId").notNull(),
  serviceName: text("serviceName").notNull(),
  hospitalName: text("hospitalName").notNull(),
  supervisorName: text("supervisorName"),
  startDate: text("startDate").notNull(),
  endDate: text("endDate"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const personalPatients = pgTable("personal_patients", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  firstName: text("firstName").notNull(),
  lastName: text("lastName").notNull(),
  dateOfBirth: text("dateOfBirth"),
  age: integer("age"),
  gender: text("gender").$type<"M" | "F">().default("M"),
  phone: text("phone"),
  status: text("status").$type<"stable" | "modere" | "critique">().default("stable").notNull(),
  admissionDate: timestamp("admissionDate").defaultNow().notNull(),
  diagnosis: text("diagnosis"),
  allergies: text("allergies"),
  antecedents: text("antecedents"),
  serviceName: text("serviceName"),
  bedNumber: integer("bedNumber"),
  encounterType: text("encounterType").$type<"consultation" | "hospitalisation">().default("hospitalisation").notNull(),
  anonymousCode: text("anonymousCode"),
  sourcePatientId: integer("sourcePatientId"),
  discharged: boolean("discharged").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, (table) => [
  check("personal_patients_age_range", sql`(age IS NULL) OR ((age >= 0) AND (age <= 130))`),
]);

export const personalNotes = pgTable("personal_notes", {
  id: serial("id").primaryKey(),
  personalPatientId: integer("personalPatientId").notNull(),
  userId: integer("userId").notNull(),
  type: text("noteType").$type<"dar" | "soap" | "libre">().default("dar").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const personalTasks = pgTable("personal_tasks", {
  id: serial("id").primaryKey(),
  personalPatientId: integer("personalPatientId").notNull(),
  userId: integer("userId").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").$type<"low" | "medium" | "high" | "urgent">().default("medium"),
  status: text("taskStatus").$type<"pending" | "completed">().default("pending"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const personalVitals = pgTable("personal_vitals", {
  id: serial("id").primaryKey(),
  personalPatientId: integer("personalPatientId").notNull(),
  userId: integer("userId").notNull(),
  temperature: text("temperature"),
  bloodPressure: text("bloodPressure"),
  heartRate: text("heartRate"),
  respiratoryRate: text("respiratoryRate"),
  oxygenSaturation: text("oxygenSaturation"),
  gcs: text("gcs"),
  pain: text("pain"),
  notes: text("notes"),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export const personalObservations = pgTable("personal_observations", {
  id: serial("id").primaryKey(),
  personalPatientId: integer("personalPatientId").notNull(),
  userId: integer("userId").notNull(),
  content: text("content").notNull(),
  category: text("obsCategory").$type<"clinique" | "infirmier" | "evolution" | "autre">().default("clinique"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const personalRecordCorrections = pgTable("personal_record_corrections", {
  id: serial("id").primaryKey(),
  personalPatientId: integer("personalPatientId").notNull(),
  userId: integer("userId").notNull(),
  targetType: text("targetType").$type<"vitals" | "observation">().notNull(),
  targetId: integer("targetId").notNull(),
  correctedContent: text("correctedContent").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("personal_record_corrections_target_idx").on(table.userId, table.personalPatientId, table.targetType, table.targetId),
  check("personal_record_corrections_target_type", sql`${table.targetType} IN ('vitals', 'observation')`),
]);

export const competences = pgTable("competences", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  rotationId: integer("rotationId"),
  title: text("title").notNull(),
  category: text("compCategory").$type<"geste_technique" | "diagnostic" | "therapeutique" | "communication" | "autre">().default("geste_technique"),
  validated: boolean("validated").default(false),
  validatedById: integer("validatedById"),
  validatedAt: text("validatedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const procedures = pgTable("procedures", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  rotationId: integer("rotationId"),
  personalPatientId: integer("personalPatientId"),
  title: text("title").notNull(),
  performedAt: timestamp("performedAt").defaultNow().notNull(),
  participationLevel: text("participationLevel").$type<"observed" | "assisted" | "supervised" | "autonomous">().notNull(),
  outcome: text("outcome").$type<"success" | "partial" | "failed">(),
  attempts: integer("attempts").default(1),
  reflection: text("reflection"),
  validated: boolean("validated").default(false),
  validatedById: integer("validatedById"),
  validatedAt: timestamp("validatedAt"),
  validatorComment: text("validatorComment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
