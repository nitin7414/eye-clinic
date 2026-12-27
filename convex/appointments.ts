import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { verifyAdminToken } from "./auth";

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    return await ctx.db.query("appointments").collect();
  },
});

export const book = mutation({
  args: {
    id: v.string(), // custom ID generated on client or server
    patientName: v.string(),
    patientPhone: v.string(),
    patientEmail: v.optional(v.string()),
    date: v.string(),
    time: v.string(),
    type: v.union(v.literal("consultation"), v.literal("follow-up"), v.literal("refraction"), v.literal("surgery")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Insert appointment
    const appointment = {
      id: args.id,
      patientName: args.patientName,
      patientPhone: args.patientPhone,
      patientEmail: args.patientEmail || "",
      date: args.date,
      time: args.time,
      status: "scheduled" as const,
      type: args.type,
      notes: args.notes || "",
    };
    await ctx.db.insert("appointments", appointment);

    // 2. Check if patient exists (case-insensitive search)
    const allPatients = await ctx.db.query("patients").collect();
    const existingPatient = allPatients.find(
      (p) => p.name.toLowerCase() === args.patientName.toLowerCase()
    );

    let patientId: string;

    if (!existingPatient) {
      // Auto-register patient to make workflow seamless
      let uniqueId = "";
      let isUnique = false;
      let attempts = 0;
      while (!isUnique && attempts < 100) {
        attempts++;
        const randomSixDigit = Math.floor(100000 + Math.random() * 900000);
        uniqueId = `PAT-${randomSixDigit}`;

        const existing = allPatients.find((p) => p.id === uniqueId);
        if (!existing) {
          isUnique = true;
        }
      }

      if (!isUnique) {
        throw new Error("Unable to generate a unique Patient ID. Please try again.");
      }

      patientId = uniqueId;
      const newPatient = {
        id: patientId,
        name: args.patientName,
        age: 35, // default
        gender: "Male" as const,
        phone: args.patientPhone,
        email: args.patientEmail || "",
        address: "Registered from Booking Portal",
        registrationDate: new Date().toISOString().split("T")[0],
        medicalHistory: [],
        reports: [],
        notes: args.notes || "Registered during website booking request.",
      };
      await ctx.db.insert("patients", newPatient);
    } else {
      patientId = existingPatient.id;
    }

    return {
      appointmentId: args.id,
      patientId,
      patientName: args.patientName,
      date: args.date,
      time: args.time,
      type: args.type,
    };
  },
});

export const updateStatus = mutation({
  args: {
    token: v.string(),
    id: v.string(),
    status: v.union(v.literal("scheduled"), v.literal("completed"), v.literal("cancelled")),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const appointment = await ctx.db
      .query("appointments")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!appointment) {
      throw new Error("Appointment not found");
    }

    await ctx.db.patch(appointment._id, {
      status: args.status,
    });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const appointment = await ctx.db
      .query("appointments")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();
    
    if (!appointment) {
      throw new Error("Appointment not found");
    }
    
    await ctx.db.delete(appointment._id);
  },
});

export const update = mutation({
  args: {
    token: v.string(),
    id: v.string(),
    patientName: v.string(),
    patientPhone: v.string(),
    patientEmail: v.optional(v.string()),
    date: v.string(),
    time: v.string(),
    type: v.union(v.literal("consultation"), v.literal("follow-up"), v.literal("refraction"), v.literal("surgery")),
    status: v.union(v.literal("scheduled"), v.literal("completed"), v.literal("cancelled")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, id, ...appointmentData } = args;
    
    const appointment = await ctx.db
      .query("appointments")
      .withIndex("by_custom_id", (q) => q.eq("id", id))
      .first();
      
    if (!appointment) {
      throw new Error("Appointment not found");
    }
    
    await ctx.db.patch(appointment._id, {
      ...appointmentData,
      patientEmail: appointmentData.patientEmail || "",
      notes: appointmentData.notes || "",
    });
  },
});
