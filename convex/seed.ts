import { mutation } from "./_generated/server";
import { INITIAL_PATIENTS, INITIAL_INVENTORY, INITIAL_APPOINTMENTS, INITIAL_REPORTS } from "../src/data/mockData";

export const run = mutation({
  args: {},
  handler: async (ctx) => {
    const patientCount = (await ctx.db.query("patients").collect()).length;
    if (patientCount === 0) {
      for (const p of INITIAL_PATIENTS) {
        await ctx.db.insert("patients", p as any);
      }
    }

    const inventoryCount = (await ctx.db.query("inventory").collect()).length;
    if (inventoryCount === 0) {
      for (const i of INITIAL_INVENTORY) {
        await ctx.db.insert("inventory", i as any);
      }
    }

    const appointmentCount = (await ctx.db.query("appointments").collect()).length;
    if (appointmentCount === 0) {
      for (const a of INITIAL_APPOINTMENTS) {
        await ctx.db.insert("appointments", a as any);
      }
    }

    const reportCount = (await ctx.db.query("reports").collect()).length;
    if (reportCount === 0) {
      for (const r of INITIAL_REPORTS) {
        await ctx.db.insert("reports", r as any);
      }
    }
  },
});
