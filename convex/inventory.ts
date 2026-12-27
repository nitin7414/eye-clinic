import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { verifyAdminToken } from "./auth";

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    return await ctx.db.query("inventory").collect();
  },
});

export const add = mutation({
  args: {
    token: v.string(),
    id: v.string(),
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
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, ...itemData } = args;

    const existing = await ctx.db
      .query("inventory")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();
    
    if (existing) {
      throw new Error("SKU/Inventory ID already exists");
    }

    await ctx.db.insert("inventory", itemData);
  },
});

export const updateStock = mutation({
  args: {
    token: v.string(),
    id: v.string(),
    newCount: v.number(),
    lastRestocked: v.string(),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const item = await ctx.db
      .query("inventory")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!item) {
      throw new Error("Inventory item not found");
    }

    await ctx.db.patch(item._id, {
      stockCount: Math.max(0, args.newCount),
      lastRestocked: args.lastRestocked,
    });
  },
});

export const quickRestock = mutation({
  args: {
    token: v.string(),
    id: v.string(),
    amount: v.number(),
    lastRestocked: v.string(),
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const item = await ctx.db
      .query("inventory")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();

    if (!item) {
      throw new Error("Inventory item not found");
    }

    await ctx.db.patch(item._id, {
      stockCount: item.stockCount + args.amount,
      lastRestocked: args.lastRestocked,
    });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const item = await ctx.db
      .query("inventory")
      .withIndex("by_custom_id", (q) => q.eq("id", args.id))
      .first();
    
    if (!item) {
      throw new Error("Inventory item not found");
    }
    
    await ctx.db.delete(item._id);
  },
});

export const update = mutation({
  args: {
    token: v.string(),
    id: v.string(),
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
  },
  handler: async (ctx, args) => {
    await verifyAdminToken(args.token);
    const { token, id, ...itemData } = args;
    
    const item = await ctx.db
      .query("inventory")
      .withIndex("by_custom_id", (q) => q.eq("id", id))
      .first();
      
    if (!item) {
      throw new Error("Inventory item not found");
    }
    
    await ctx.db.patch(item._id, itemData);
  },
});
