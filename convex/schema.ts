import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    image: v.string(),
    clerkId: v.string(),
    lastSeen: v.number(),
  }).index("by_clerkId", ["clerkId"]),

  conversations: defineTable({
    members: v.array(v.string()), 
    isGroup: v.optional(v.boolean()), 
    groupName: v.optional(v.string()), 
    admin: v.optional(v.string()), 
    deletedBy: v.optional(v.array(v.string())),
  }),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.string(), 
    body: v.string(),
    isRead: v.optional(v.boolean()),
    deletedBy: v.optional(v.array(v.string())),
    reactions: v.optional(v.array(v.object({
      userId: v.string(),
      emoji: v.string()
    }))), 
  }).index("by_conversationId", ["conversationId"]),

  typingIndicators: defineTable({
    conversationId: v.id("conversations"),
    typerId: v.string(), 
    isTyping: v.boolean(),
  }).index("by_conversation_and_typer", ["conversationId", "typerId"]),
});