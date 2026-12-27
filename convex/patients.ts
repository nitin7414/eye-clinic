import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { verifyAdminToken } from "./auth";

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    return await ctx.db.query("patients").collect();
  },
});

export const add = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    age: v.number(),
    gender: v.union(v.literal("Male"), v.literal("Female"), v.literal("Other")),
    phone: v.string(),
    email: v.string(),
    address: v.string(),
    registrationDate: v.string(),
    medicalHistory: v.array(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, ...patientData } = args;
    
    // Generate unique 6-digit patient ID: PAT-XXXXXX
    let uniqueId = "";
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 100) {
      attempts++;
      const randomSixDigit = Math.floor(100000 + Math.random() * 900000);
      uniqueId = `PAT-${randomSixDigit}`;

      const existing = await ctx.db
        .query("patients")
        .withIndex("by_custom_id", (q) => q.eq("id", uniqueId))
        .first();
      
      if (!existing) {
        isUnique = true;
      }
    }

    if (!isUnique) {
      throw new Error("Unable to generate a unique Patient ID. Please try again.");
    }

    const newPatient = {
      ...patientData,
      id: uniqueId,
      reports: [],
    };

    await ctx.db.insert("patients", newPatient);
    return { id: uniqueId };
  },
});

// A query helper (internal use or for reports linking) to update patient reports
export const linkReport = mutation({
  args: {
    token: v.string(),
    patientId: v.string(),
    reportId: v.string(),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();
    
    if (!patient) {
      throw new Error("Patient not found");
    }

    await ctx.db.patch(patient._id, {
      reports: [...patient.reports, args.reportId],
    });
  },
});

export const getPublicDetails = query({
  args: { patientId: v.string() },
  handler: async (ctx, args) => {
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.patientId))
      .first();

    if (!patient) return null;

    const allAppointments = await ctx.db.query("appointments").collect();
    const patientAppointments = allAppointments.filter(
      (apt) => apt.patientName.toLowerCase() === patient.name.toLowerCase()
    );

    return {
      id: patient.id,
      name: patient.name,
      phone: patient.phone,
      email: patient.email,
      registrationDate: patient.registrationDate,
      appointments: patientAppointments,
    };
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();
    
    if (!patient) {
      throw new Error("Patient not found");
    }
    
    // Also delete any reports associated with this patient
    const allReports = await ctx.db.query("reports").collect();
    const patientReports = allReports.filter((r) => r.patientId === args.id);
    for (const r of patientReports) {
      await ctx.db.delete(r._id);
    }

    await ctx.db.delete(patient._id);
  },
});

export const update = mutation({
  args: {
    token: v.string(),
    id: v.string(),
    name: v.string(),
    age: v.number(),
    gender: v.union(v.literal("Male"), v.literal("Female"), v.literal("Other")),
    phone: v.string(),
    email: v.string(),
    address: v.string(),
    medicalHistory: v.array(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, id, ...patientData } = args;
    
    const patient = await ctx.db
      .query("patients")
      .withIndex("by_custom_id", (q) => q.eq("id", id))
      .first();
      
    if (!patient) {
      throw new Error("Patient not found");
    }
    
    await ctx.db.patch(patient._id, patientData);
  },
});
