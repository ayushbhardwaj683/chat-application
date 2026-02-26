import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      body: args.body,
      senderId: identity.subject,
      isRead: false,
    });

    // 👈 NEW: If the conversation was "deleted" by the other user, un-delete it so it reappears for them!
    const conversation = await ctx.db.get(args.conversationId);
    if (conversation && conversation.deletedBy && conversation.deletedBy.length > 0) {
      await ctx.db.patch(args.conversationId, { deletedBy: [] }); 
    }
  },
});

export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return []; // Return empty array if not authenticated

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    // 👈 NEW: Only return messages that HAVE NOT been deleted by this specific user
    return messages.filter((msg) => {
      const deletedBy = msg.deletedBy || [];
      return !deletedBy.includes(identity.subject);
    });
  },
});

// Mutation to mark messages as read
export const markAsRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    for (const msg of messages) {
      // If the message is NOT from me, and it is unread, mark it as read
      if (msg.senderId !== identity.subject && !msg.isRead) {
        await ctx.db.patch(msg._id, { isRead: true });
      }
    }
  },
});

// ... existing imports ...

// 👇 NEW: Toggle reaction on a message
export const toggleReaction = mutation({
  args: {
    messageId: v.id("messages"),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const message = await ctx.db.get(args.messageId);
    if (!message) return;

    const reactions = message.reactions || [];
    const existingReactionIndex = reactions.findIndex(r => r.userId === identity.subject);

    if (existingReactionIndex !== -1) {
      // User has already reacted
      if (reactions[existingReactionIndex].emoji === args.emoji) {
        // Clicked same emoji -> Remove it
        reactions.splice(existingReactionIndex, 1);
      } else {
        // Clicked different emoji -> Switch it
        reactions[existingReactionIndex].emoji = args.emoji;
      }
    } else {
      // New reaction -> Add it
      reactions.push({ userId: identity.subject, emoji: args.emoji });
    }

    await ctx.db.patch(args.messageId, { reactions });
  },
});