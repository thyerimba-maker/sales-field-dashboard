import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { createUserBackup, exportBackupAsJSON, exportBackupAsCSV, calculateBackupStats } from "./backup";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  leads: router({
    list: protectedProcedure.query(({ ctx }) => db.getUserLeads(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        phone: z.string().min(1),
        email: z.string().email().optional(),
        product: z.string().min(1),
        source: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => db.createLead(ctx.user.id, input)),
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => db.getLead(input.id, ctx.user.id)),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        product: z.string().optional(),
        status: z.enum(["leads", "atendimento", "aguardando", "confirmado", "em_rota", "concluido", "venda_feita", "venda_perdida"]).optional(),
        notes: z.string().optional(),
        lastContact: z.date().optional(),
      }))
      .mutation(({ ctx, input }) => {
        const { id, ...data } = input;
        return db.updateLead(id, ctx.user.id, data);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => db.deleteLead(input.id, ctx.user.id)),
    close: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["venda_feita", "venda_perdida"]),
        reason: z.string().min(1),
        followUpDate: z.date().optional(),
      }))
      .mutation(({ ctx, input }) => db.closeLead(input.id, ctx.user.id, input.status, input.reason, input.followUpDate)),
    getClosed: protectedProcedure.query(({ ctx }) => db.getClosedLeads(ctx.user.id)),
    getFollowUp: protectedProcedure.query(({ ctx }) => db.getFollowUpLeads(ctx.user.id)),
    getMonthlySales: protectedProcedure
      .input(z.object({
        year: z.number().optional(),
        month: z.number().optional(),
      }))
      .query(({ ctx, input }) => db.getMonthlySales(ctx.user.id, input.year, input.month)),
    getMonthlySalesStats: protectedProcedure
      .input(z.object({
        year: z.number().optional(),
        month: z.number().optional(),
      }))
      .query(({ ctx, input }) => db.getMonthlySalesStats(ctx.user.id, input.year, input.month)),
  }),

  sales: router({
    list: protectedProcedure.query(({ ctx }) => db.getUserSales(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({
        leadId: z.number(),
        amount: z.number().positive(),
        product: z.string().min(1),
        paymentMethod: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createSale(ctx.user.id, input);
        await db.updateLead(input.leadId, ctx.user.id, { status: "concluido" });
        return result;
      }),
    getByDateRange: protectedProcedure
      .input(z.object({
        startDate: z.date(),
        endDate: z.date(),
      }))
      .query(({ ctx, input }) => db.getSalesByDateRange(ctx.user.id, input.startDate, input.endDate)),
  }),

  metrics: router({
    getDaily: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(({ ctx, input }) => db.getDailyMetrics(ctx.user.id, input.date)),
    getRange: protectedProcedure
      .input(z.object({
        startDate: z.string(),
        endDate: z.string(),
      }))
      .query(({ ctx, input }) => db.getUserMetricsRange(ctx.user.id, input.startDate, input.endDate)),
  }),

  contactHistory: router({
    getByLead: protectedProcedure
      .input(z.object({ leadId: z.number() }))
      .query(({ input }) => db.getLeadContactHistory(input.leadId)),
    create: protectedProcedure
      .input(z.object({
        leadId: z.number(),
        type: z.enum(["call", "whatsapp", "email", "meeting", "note"]),
        description: z.string().optional(),
        duration: z.number().optional(),
        outcome: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => db.createContactHistory(ctx.user.id, input)),
  }),

  backup: router({
    createBackup: protectedProcedure.query(async ({ ctx }) => createUserBackup(ctx.user.id)),
    exportJSON: protectedProcedure.query(async ({ ctx }) => {
      const backup = await createUserBackup(ctx.user.id);
      return { data: exportBackupAsJSON(backup), filename: `backup_vendas_${new Date().toISOString().split('T')[0]}.json` };
    }),
    exportCSV: protectedProcedure.query(async ({ ctx }) => {
      const backup = await createUserBackup(ctx.user.id);
      return { data: exportBackupAsCSV(backup), filename: `backup_vendas_${new Date().toISOString().split('T')[0]}.csv` };
    }),
    getStats: protectedProcedure.query(async ({ ctx }) => {
      const backup = await createUserBackup(ctx.user.id);
      return calculateBackupStats(backup);
    }),
  }),
});

export type AppRouter = typeof appRouter;
