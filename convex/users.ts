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

    // 3. Insert new user if they don't exist
    return await ctx.db.insert("users", {
      name: args.name,
      image: args.image,
      clerkId: args.clerkId,
      lastSeen: Date.now(), // Added this to satisfy your schema
    });
  },
});


export const getUsers = query({
  args: {
    searchTerm: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Get the currently authenticated user
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    // 2. Fetch all users from the database
    const users = await ctx.db.query("users").collect();

    // 3. Filter out the current user and apply the search term
    return users.filter((user) => {
      // Clerk's ID maps to Convex's identity.subject
      const isNotMe = user.clerkId !== identity.subject; 
      
      const matchesSearch = args.searchTerm
        ? user.name.toLowerCase().includes(args.searchTerm.toLowerCase())
        : true;

      return isNotMe && matchesSearch;
    });
  },
});

// Add this new mutation to update the user's online status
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
      // Update their lastSeen timestamp to right now
      await ctx.db.patch(user._id, { lastSeen: Date.now() });
    }
  },
});