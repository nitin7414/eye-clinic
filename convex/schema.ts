import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  patients: defineTable({
    id: v.string(), // custom clinical ID (e.g. PAT-001)
    name: v.string(),
    age: v.number(),
    gender: v.union(v.literal("Male"), v.literal("Female"), v.literal("Other")),
    phone: v.string(),
    email: v.string(),
    address: v.string(),
    registrationDate: v.string(),
    medicalHistory: v.array(v.string()),
    reports: v.array(v.string()), // custom report IDs
    notes: v.optional(v.string()),
    needRevision: v.optional(v.boolean()),
    invoices: v.optional(v.array(v.string())), // invoice IDs e.g. REC-0001
  }).index("by_custom_id", ["id"]),

  inventory: defineTable({
    id: v.string(), // custom ID (e.g. INV-G001)
    name: v.string(),
    category: v.union(v.literal("glasses"), v.literal("medicines"), v.literal("drops"), v.literal("other")),
    sku: v.string(),
    stockCount: v.number(),
    minStockCount: v.number(),
    unitPrice: v.number(),
    sellingPrice: v.number(),
    description: v.string(),
    lastRestocked: v.string(),
    gst: v.optional(v.number()),
  }).index("by_custom_id", ["id"]),

  appointments: defineTable({
    id: v.string(), // custom ID (e.g. APT-001)
    patientName: v.string(),
    patientPhone: v.string(),
    patientEmail: v.optional(v.string()),
    date: v.string(),
    time: v.string(),
    status: v.union(v.literal("scheduled"), v.literal("completed"), v.literal("cancelled")),
    type: v.union(v.literal("consultation"), v.literal("follow-up"), v.literal("refraction"), v.literal("surgery")),
    notes: v.optional(v.string()),
  }).index("by_custom_id", ["id"]),

  reports: defineTable({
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
    needRevision: v.optional(v.boolean()),
  }).index("by_custom_id", ["id"]),

  invoices: defineTable({
    invoiceId: v.string(), // sequential e.g. REC-0001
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
  }).index("by_invoice_id", ["invoiceId"])
    .index("by_patient_id", ["patientId"]),
});
