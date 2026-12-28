import { pgTable, uuid, text, timestamp, integer, jsonb, primaryKey, boolean } from "drizzle-orm/pg-core";
import { analyses, jobs } from "./schema";

export const accounts = pgTable("rolviora_accounts", {
  id: uuid("id").primaryKey(), email: text("email").unique(), phone: text("phone").unique(),
  verified: boolean("verified").default(false).notNull(), passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const authLinks = pgTable("rolviora_auth_links", {
  issuer: text("issuer").notNull(), subject: text("subject").notNull(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
}, t => [primaryKey({ columns: [t.issuer, t.subject] })]);
export const sessions = pgTable("rolviora_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
export const owners = pgTable("rolviora_analysis_owners", {
  analysisId: uuid("analysis_id").primaryKey().references(() => analyses.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
});
export const privateSaved = pgTable("rolviora_saved_jobs", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [primaryKey({ columns: [t.accountId, t.jobId] })]);
export const workspaces = pgTable("rolviora_workspaces", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  revision: integer("revision").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const authLimits = pgTable("rolviora_auth_limits", {
  key: text("key").primaryKey(), count: integer("count").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

