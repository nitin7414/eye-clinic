import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { verifyAdminToken } from "./auth";

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    return await ctx.db.query("reports").collect();
  },
});

export const add = mutation({
  args: {
    token: v.string(),
    id: v.string(), // custom ID (e.g. REP-101)
    patientId: v.string(),
    patientName: v.string(),
    patientAge: v.number(),
    patientGender: v.string(),
    date: v.string(),
    doctorName: v.string(),
    complaints: v.string(),
    diagnosis: v.string(),
    visualAcuity: v.any(),
    iop: v.optional(v.any()),
    slitLamp: v.optional(v.any()),
    fundus: v.optional(v.any()),
    glassesPrescription: v.optional(v.any()),
    medicinePrescription: v.array(v.any()),
    customFields: v.array(v.any()),
    generalNotes: v.optional(v.string()),
    isConfirmed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, ...reportData } = args;

    // 1. Insert report with isConfirmed defaulted to false
    await ctx.db.insert("reports", {
      ...reportData,
      isConfirmed: reportData.isConfirmed || false
    });

    // 2. Link report to patient record
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();
    
    if (patient) {
      const updatedReports = [...patient.reports, args.id];
      await ctx.db.patch(patient._id, { reports: updatedReports });
    }

    // 3. Auto-complete today's scheduled appointments for this patient
    const appointments = await ctx.db.query("appointments").collect();
    for (const apt of appointments) {
      const nameMatches = apt.patientName.toLowerCase() === args.patientName.toLowerCase();
      const dateMatches = apt.date === args.date;
      if (nameMatches && dateMatches && apt.status === "scheduled") {
        await ctx.db.patch(apt._id, { status: "completed" });
      }
    }
  },
});

export const update = mutation({
  args: {
    token: v.string(),
    id: v.string(), // custom ID (e.g. REP-101)
    patientId: v.string(),
    patientName: v.string(),
    patientAge: v.number(),
    patientGender: v.string(),
    date: v.string(),
    doctorName: v.string(),
    complaints: v.string(),
    diagnosis: v.string(),
    visualAcuity: v.any(),
    iop: v.optional(v.any()),
    slitLamp: v.optional(v.any()),
    fundus: v.optional(v.any()),
    glassesPrescription: v.optional(v.any()),
    medicinePrescription: v.array(v.any()),
    customFields: v.array(v.any()),
    generalNotes: v.optional(v.string()),
    isConfirmed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, ...reportData } = args;

    const report = await ctx.db
      .query("reports")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!report) {
      throw new Error("Report not found");
    }

    if (report.isConfirmed) {
      throw new Error("Cannot edit a finalized prescription");
    }

    await ctx.db.patch(report._id, {
      ...reportData,
      needRevision: false
    });

    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();
    if (patient) {
      await ctx.db.patch(patient._id, { needRevision: false });
    }
  },
});

export const confirm = mutation({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const report = await ctx.db
      .query("reports")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!report) {
      throw new Error("Report not found");
    }

    if (report.isConfirmed) {
      throw new Error("Prescription is already confirmed");
    }

    // 1. Mark as confirmed
    await ctx.db.patch(report._id, { isConfirmed: true });

    // 2. Decrement stock for prescribed medicines or eye drops by quantity
    const inventoryItems = await ctx.db.query("inventory").collect();
    const prescriptions = report.medicinePrescription || [];
    for (const p of prescriptions) {
      if (p.name) {
        const matchingItem = inventoryItems.find(
          (inv) => inv.name.toLowerCase() === p.name.toLowerCase()
        );
        if (matchingItem) {
          const qty = p.quantity || 1;
          const newStock = Math.max(0, matchingItem.stockCount - qty);
          await ctx.db.patch(matchingItem._id, { stockCount: newStock });
        }
      }
    }
  }
});

export const remove = mutation({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const report = await ctx.db
      .query("reports")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();
      
    if (!report) {
      throw new Error("Report not found");
    }
    
    // 1. Restore inventory if report was confirmed
    if (report.isConfirmed) {
      const oldMeds = report.medicinePrescription || [];
      const inventoryItems = await ctx.db.query("inventory").collect();
      for (const med of oldMeds) {
        if (med.name) {
          const matchingItem = inventoryItems.find((inv) => inv.name.toLowerCase() === med.name.toLowerCase());
          if (matchingItem) {
            const qty = med.quantity || 1;
            await ctx.db.patch(matchingItem._id, { stockCount: matchingItem.stockCount + qty });
          }
        }
      }
    }
    
    // 2. Remove reference from patient
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", report.patientId))
      .first();
    if (patient) {
      const updatedReports = patient.reports.filter((rId: string) => rId !== args.id);
      await ctx.db.patch(patient._id, { reports: updatedReports });
    }
    
    // 3. Delete report
    await ctx.db.delete(report._id);
  },
});

export const setNeedRevision = mutation({
  args: { 
    token: v.string(), 
    id: v.string(), 
    patientId: v.string(), 
    needRevision: v.boolean() 
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    
    const report = await ctx.db
      .query("reports")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!report) {
      throw new Error("Report not found");
    }

    if (report.isConfirmed && args.needRevision) {
      const inventoryItems = await ctx.db.query("inventory").collect();
      const prescriptions = report.medicinePrescription || [];
      for (const p of prescriptions) {
        if (p.name) {
          const matchingItem = inventoryItems.find(
            (inv) => inv.name.toLowerCase() === p.name.toLowerCase()
          );
          if (matchingItem) {
            const qty = p.quantity || 1;
            await ctx.db.patch(matchingItem._id, {
              stockCount: matchingItem.stockCount + qty
            });
          }
        }
      }
      await ctx.db.patch(report._id, { isConfirmed: false });
    }

    await ctx.db.patch(report._id, { needRevision: args.needRevision });

    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();
    
    if (patient) {
      await ctx.db.patch(patient._id, { needRevision: args.needRevision });
    }
  }
});

