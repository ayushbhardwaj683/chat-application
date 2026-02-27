import { mutation,query } from "./_generated/server";
import { v } from "convex/values";

export const storeUser = mutation({
  args: {
    name: v.string(),
    image: v.string(), 
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
   
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (existingUser) {
      
      if (existingUser.name !== args.name || existingUser.image !== args.image) {
        await ctx.db.patch(existingUser._id, {
          name: args.name,
          image: args.image,
        });
      }
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      name: args.name,
      image: args.image,
      clerkId: args.clerkId,
      lastSeen: Date.now(), 
    });
  },
});


export const getUsers = query({
  args: {
    searchTerm: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const users = await ctx.db.query("users").collect();

    return users.filter((user) => {
      const isNotMe = user.clerkId !== identity.subject; 
      
      const matchesSearch = args.searchTerm
        ? user.name.toLowerCase().includes(args.searchTerm.toLowerCase())
        : true;

      return isNotMe && matchesSearch;
    });
  },
});

export const updatePresence = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (user) {
      await ctx.db.patch(user._id, { lastSeen: Date.now() });
    }
  },
});