import { mutation, query } from "./_generated/server"; // 👈 Make sure query is imported!
import { v } from "convex/values";

export const createOrGetConversation = mutation({
  // ... (Keep your existing createOrGetConversation code exactly as is)
  args: {
    participantId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const currentUserId = identity.subject;

    const allConversations = await ctx.db.query("conversations").collect();
    
    const existingConversation = allConversations.find(
      (conv) =>
        conv.members.includes(currentUserId) &&
        conv.members.includes(args.participantId)
    );

    if (existingConversation) {
      return existingConversation._id;
    }

    return await ctx.db.insert("conversations", {
      members: [currentUserId, args.participantId],
    });
  },
});

// 👇 ADD THIS NEW QUERY TO THE BOTTOM 👇
export const getConversationUser = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) return null;

    if (conversation.isGroup) {
      return {
        name: conversation.groupName,
        image: "/group-placeholder.png", // Use a real URL or asset here
        isGroup: true,
      };
    }

    const otherMemberId = conversation.members.find((id) => id !== identity.subject);
    if (!otherMemberId) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", otherMemberId))
      .unique();
  },
});

// ... (keep createOrGetConversation and getConversationUser as they are)

export const clearChat = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    // Soft delete: Add the user's ID to the deletedBy array for all current messages
    for (const msg of messages) {
      const deletedBy = msg.deletedBy || [];
      if (!deletedBy.includes(identity.subject)) {
        await ctx.db.patch(msg._id, { deletedBy: [...deletedBy, identity.subject] });
      }
    }
  },
});

export const deleteChat = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    // 1. Soft delete all messages (same as clearChat)
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    for (const msg of messages) {
      const deletedBy = msg.deletedBy || [];
      if (!deletedBy.includes(identity.subject)) {
        await ctx.db.patch(msg._id, { deletedBy: [...deletedBy, identity.subject] });
      }
    }

    // 2. Soft delete the conversation so it hides from the sidebar
    const conversation = await ctx.db.get(args.conversationId);
    if (conversation) {
      const deletedBy = conversation.deletedBy || [];
      if (!deletedBy.includes(identity.subject)) {
        await ctx.db.patch(args.conversationId, { deletedBy: [...deletedBy, identity.subject] });
      }
    }
  },
});

// ... existing imports ...

// 👇 NEW: Mutation to create a group chat
export const createGroup = mutation({
  args: {
    members: v.array(v.string()),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    // Add the creator to the members list
    const allMembers = [...args.members, identity.subject];

    const conversationId = await ctx.db.insert("conversations", {
      members: allMembers,
      isGroup: true,
      groupName: args.name,
      admin: identity.subject,
      deletedBy: [],
    });

    return conversationId;
  },
});