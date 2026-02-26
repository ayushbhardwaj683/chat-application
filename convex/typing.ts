import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const setTyping = mutation({
  args: {
    conversationId: v.id("conversations"),
    isTyping: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    // Check if a typing record already exists for this user in this chat
    const existing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation_and_typer", (q) => 
        q.eq("conversationId", args.conversationId).eq("typerId", identity.subject)
      )
      .unique();

    if (existing) {
      // Update existing record
      await ctx.db.patch(existing._id, { isTyping: args.isTyping });
    } else {
      // Create new record
      await ctx.db.insert("typingIndicators", {
        conversationId: args.conversationId,
        typerId: identity.subject,
        isTyping: args.isTyping,
      });
    }
  },
});

export const getTypingStatus = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;

    // Fetch anyone typing in this conversation
    const indicators = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation_and_typer", (q) => q.eq("conversationId", args.conversationId))
      .filter((q) => q.eq(q.field("isTyping"), true))
      .collect();

    // Return true if ANY user (who is NOT the current logged-in user) is typing
    return indicators.some(ind => ind.typerId !== identity.subject);
  },
});