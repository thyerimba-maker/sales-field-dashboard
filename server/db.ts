import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, leads, sales, contactHistory, dailyMetrics, InsertLead, InsertSale, InsertContactHistory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// LEADS QUERIES
export async function createLead(userId: number, data: Omit<InsertLead, 'userId'>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(leads).values({
    ...data,
    userId,
  });

  return result;
}

export async function getUserLeads(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(leads).where(eq(leads.userId, userId)).orderBy(desc(leads.createdAt));
}

export async function getLead(leadId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(leads).where(and(eq(leads.id, leadId), eq(leads.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateLead(leadId: number, userId: number, data: Partial<InsertLead>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.update(leads).set({ ...data, updatedAt: new Date() }).where(and(eq(leads.id, leadId), eq(leads.userId, userId)));
}

export async function deleteLead(leadId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(leads).where(and(eq(leads.id, leadId), eq(leads.userId, userId)));
}

// SALES QUERIES
export async function createSale(userId: number, data: Omit<InsertSale, 'userId'>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(sales).values({
    ...data,
    userId,
  });
}

export async function getUserSales(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(sales).where(eq(sales.userId, userId)).orderBy(desc(sales.createdAt));
}

export async function getSalesByDateRange(userId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(sales).where(
    and(
      eq(sales.userId, userId),
      gte(sales.createdAt, startDate),
      lte(sales.createdAt, endDate)
    )
  ).orderBy(desc(sales.createdAt));
}

// CONTACT HISTORY QUERIES
export async function createContactHistory(userId: number, data: Omit<InsertContactHistory, 'userId'>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(contactHistory).values({
    ...data,
    userId,
  });
}

export async function getLeadContactHistory(leadId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(contactHistory).where(eq(contactHistory.leadId, leadId)).orderBy(desc(contactHistory.createdAt));
}

// METRICS QUERIES
export async function getDailyMetrics(userId: number, date: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(dailyMetrics).where(
    and(eq(dailyMetrics.userId, userId), eq(dailyMetrics.date, date))
  ).limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function updateOrCreateDailyMetrics(userId: number, date: string, updates: Partial<typeof dailyMetrics.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getDailyMetrics(userId, date);

  if (existing) {
    return db.update(dailyMetrics).set({ ...updates, updatedAt: new Date() }).where(eq(dailyMetrics.id, existing.id));
  } else {
    return db.insert(dailyMetrics).values({
      userId,
      date,
      ...updates,
    });
  }
}

export async function getUserMetricsRange(userId: number, startDate: string, endDate: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(dailyMetrics).where(
    and(
      eq(dailyMetrics.userId, userId),
      gte(dailyMetrics.date, startDate),
      lte(dailyMetrics.date, endDate)
    )
  ).orderBy(desc(dailyMetrics.date));
}

// LEAD CLOSURE QUERIES
export async function closeLead(leadId: number, userId: number, status: 'venda_feita' | 'venda_perdida', reason: string, followUpDate?: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.update(leads).set({
    status,
    closureReason: reason,
    closureDate: new Date(),
    followUpDate: followUpDate || null,
    updatedAt: new Date(),
  }).where(and(eq(leads.id, leadId), eq(leads.userId, userId)));
}

export async function getClosedLeads(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(leads).where(
    and(
      eq(leads.userId, userId),
      gte(leads.closureDate, new Date('1970-01-01'))
    )
  ).orderBy(desc(leads.closureDate));
}

export async function getFollowUpLeads(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const now = new Date();
  return db.select().from(leads).where(
    and(
      eq(leads.userId, userId),
      lte(leads.followUpDate, now)
    )
  ).orderBy(desc(leads.followUpDate));
}

export async function getMonthlySales(userId: number, year?: number, month?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const now = new Date();
  const targetYear = year || now.getFullYear();
  const targetMonth = month !== undefined ? month : now.getMonth() + 1;

  const startDate = new Date(targetYear, targetMonth - 1, 1);
  const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

  const result = await db.select({
    id: leads.id,
    name: leads.name,
    phone: leads.phone,
    product: leads.product,
    saleAmount: leads.saleAmount,
    closureDate: leads.closureDate,
    status: leads.status,
    closureReason: leads.closureReason,
  }).from(leads).where(
    and(
      eq(leads.userId, userId),
      eq(leads.status, 'venda_feita'),
      gte(leads.closureDate, startDate),
      lte(leads.closureDate, endDate)
    )
  ).orderBy(desc(leads.closureDate));

  return result;
}

export async function getMonthlySalesStats(userId: number, year?: number, month?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const now = new Date();
  const targetYear = year || now.getFullYear();
  const targetMonth = month !== undefined ? month : now.getMonth() + 1;

  const startDate = new Date(targetYear, targetMonth - 1, 1);
  const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

  const completedSales = await db.select({
    count: sql<number>`COUNT(*)`,
    total: sql<number>`COALESCE(SUM(${leads.saleAmount}), 0)`,
  }).from(leads).where(
    and(
      eq(leads.userId, userId),
      eq(leads.status, 'venda_feita'),
      gte(leads.closureDate, startDate),
      lte(leads.closureDate, endDate)
    )
  );

  const lostSales = await db.select({
    count: sql<number>`COUNT(*)`,
  }).from(leads).where(
    and(
      eq(leads.userId, userId),
      eq(leads.status, 'venda_perdida'),
      gte(leads.closureDate, startDate),
      lte(leads.closureDate, endDate)
    )
  );

  return {
    completedCount: completedSales[0]?.count || 0,
    totalAmount: completedSales[0]?.total || 0,
    lostCount: lostSales[0]?.count || 0,
    year: targetYear,
    month: targetMonth,
  };
}
