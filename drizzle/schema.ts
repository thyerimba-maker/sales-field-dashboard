import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Leads table - stores all sales leads with contact information and status
 */
export const leads = mysqlTable("leads", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: varchar("email", { length: 320 }),
  product: varchar("product", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["leads", "atendimento", "aguardando", "confirmado", "em_rota", "concluido", "venda_feita", "venda_perdida"]).default("leads").notNull(),
  source: varchar("source", { length: 100 }).default("direto"),
  notes: text("notes"),
  closureReason: varchar("closureReason", { length: 255 }), // Motivo da finalização
  closureDate: timestamp("closureDate"), // Data da finalização
  followUpDate: timestamp("followUpDate"), // Data agendada para follow-up
  saleAmount: int("saleAmount"), // Valor da venda em centavos
  lastContact: timestamp("lastContact"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

/**
 * Sales table - records completed sales transactions
 */
export const sales = mysqlTable("sales", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  leadId: int("leadId").notNull(),
  amount: int("amount").notNull(), // Stored in cents (e.g., 284000 = R$ 2.840,00)
  product: varchar("product", { length: 255 }).notNull(),
  paymentMethod: varchar("paymentMethod", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Sale = typeof sales.$inferSelect;
export type InsertSale = typeof sales.$inferInsert;

/**
 * Contact history table - tracks all interactions with leads
 */
export const contactHistory = mysqlTable("contactHistory", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId").notNull(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["call", "whatsapp", "email", "meeting", "note"]).notNull(),
  description: text("description"),
  duration: int("duration"), // Duration in seconds for calls
  outcome: varchar("outcome", { length: 100 }), // e.g., "interested", "not_interested", "callback"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContactHistory = typeof contactHistory.$inferSelect;
export type InsertContactHistory = typeof contactHistory.$inferInsert;

/**
 * Daily metrics table - stores aggregated performance metrics
 */
export const dailyMetrics = mysqlTable("dailyMetrics", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD format
  salesAmount: int("salesAmount").default(0), // Total sales in cents
  salesCount: int("salesCount").default(0),
  newLeads: int("newLeads").default(0),
  conversions: int("conversions").default(0),
  calls: int("calls").default(0),
  messages: int("messages").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyMetrics = typeof dailyMetrics.$inferSelect;
export type InsertDailyMetrics = typeof dailyMetrics.$inferInsert;
