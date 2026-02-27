import { mutation, query } from "./_generated/server"; 
import { v } from "convex/values";

export const createOrGetConversation = mutation({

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
        image: "/group-placeholder.png", 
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


export const clearChat = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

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
  },
});

export const deleteChat = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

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

    const conversation = await ctx.db.get(args.conversationId);
    if (conversation) {
      const deletedBy = conversation.deletedBy || [];
      if (!deletedBy.includes(identity.subject)) {
        await ctx.db.patch(args.conversationId, { deletedBy: [...deletedBy, identity.subject] });
      }
    }
  },
});

export const createGroup = mutation({
  args: {
    members: v.array(v.string()),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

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