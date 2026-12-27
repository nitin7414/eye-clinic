import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { verifyAdminToken } from "./auth";

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const invoices = await ctx.db.query("invoices").collect();
    // Sort by invoiceId descending (most recent first)
    return invoices.sort((a, b) => b.invoiceId.localeCompare(a.invoiceId));
  },
});

export const add = mutation({
  args: {
    token: v.string(),
    patientId: v.string(),
    patientName: v.string(),
    patientPhone: v.optional(v.string()),
    reportId: v.string(),
    date: v.string(),
    amount: v.number(),
    paymentMethod: v.string(),
    items: v.array(v.object({
      name: v.string(),
      quantity: v.number(),
      unitPrice: v.number(),
      total: v.number(),
    })),
    consultationFee: v.number(),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, ...invoiceData } = args;

    // Generate sequential invoice ID (REC-0001, REC-0002, ...)
    const existing = await ctx.db.query("invoices").collect();
    const nextNum = existing.length + 1;
    const invoiceId = `REC-${String(nextNum).padStart(4, "0")}`;

    // Insert the invoice record
    await ctx.db.insert("invoices", {
      ...invoiceData,
      invoiceId,
    });

    // Link invoiceId to the patient record
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();

    if (patient) {
      const existingInvoices = patient.invoices || [];
      await ctx.db.patch(patient._id, {
        invoices: [...existingInvoices, invoiceId],
      });
    }

    return invoiceId;
  },
});
