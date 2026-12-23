import { sql } from "drizzle-orm";
import {
  boolean, char, check, date, index, jsonb, pgEnum, pgTable, text,
  timestamp, unique, uuid, varchar,
} from "drizzle-orm/pg-core";

export const category = pgEnum("category", ["pengurus", "anggota", "semua"]);
export const sessionStatus = pgEnum("session_status", ["draft", "published", "closed", "cancelled"]);

const id = () => uuid().primaryKey().defaultRandom();
const tstz = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable("users", {
  id: id(),
  name: varchar({ length: 150 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

export const participants = pgTable("participants", {
  id: id(),
  name: varchar({ length: 150 }).notNull(),
  category: category().notNull(),
  nim: varchar({ length: 20 }).unique(),
  memberCode: varchar("member_code", { length: 20 }).unique(),
  position: varchar({ length: 100 }),
  isActive: boolean("is_active").notNull().default(true),
}, (t) => [
  check("participant_identity", sql`(${t.category} = 'pengurus' AND ${t.nim} IS NOT NULL AND ${t.memberCode} IS NULL) OR (${t.category} = 'anggota' AND ${t.memberCode} IS NOT NULL AND ${t.nim} IS NULL)`),
  index().on(t.name),
  index().on(t.category, t.isActive),
]);

export const attendanceSessions = pgTable("attendance_sessions", {
  id: id(),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  title: varchar({ length: 200 }).notNull(),
  category: category().notNull(),
  eventDate: date("event_date").notNull(),
  // nullable untuk data lama (langsung berstatus closed)
  opensAt: tstz("opens_at"),
  closesAt: tstz("closes_at"),
  tokenHash: text("token_hash").unique(),
  status: sessionStatus().notNull().default("draft"),
}, (t) => [
  check("session_window", sql`${t.closesAt} > ${t.opensAt}`),
  check("session_complete", sql`${t.status} IN ('closed', 'cancelled') OR (${t.opensAt} IS NOT NULL AND ${t.closesAt} IS NOT NULL AND ${t.tokenHash} IS NOT NULL)`),
  index().on(t.status, t.closesAt),
  index().on(t.category, t.eventDate),
]);

export const attendanceRecords = pgTable("attendance_records", {
  id: id(),
  sessionId: uuid("session_id").notNull().references(() => attendanceSessions.id),
  participantId: uuid("participant_id").notNull().references(() => participants.id),
  participantName: varchar("participant_name", { length: 150 }).notNull(),
  participantIdentifier: varchar("participant_identifier", { length: 20 }).notNull(),
  participantPosition: varchar("participant_position", { length: 100 }),
  attendanceStatus: char("attendance_status", { length: 1 }),
  reason: text(),
  source: varchar({ length: 20 }),
  submittedAt: tstz("submitted_at"),
}, (t) => [
  unique().on(t.sessionId, t.participantId),
  index().on(t.participantId),
  check("status_valid", sql`${t.attendanceStatus} IN ('H', 'I', 'S', 'A')`),
  // data import lama tidak menyimpan alasan izin
  check("izin_needs_reason", sql`${t.attendanceStatus} IS DISTINCT FROM 'I' OR NULLIF(TRIM(${t.reason}), '') IS NOT NULL OR ${t.source} IS NOT DISTINCT FROM 'import'`),
]);

export const auditLogs = pgTable("audit_logs", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id),
  attendanceRecordId: uuid("attendance_record_id").notNull().references(() => attendanceRecords.id),
  action: varchar({ length: 50 }).notNull(),
  oldValue: jsonb("old_value"),
  newValue: jsonb("new_value"),
  createdAt: tstz("created_at").notNull().defaultNow(),
}, (t) => [index().on(t.attendanceRecordId), index().on(t.userId)]);
