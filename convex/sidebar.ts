import { query } from "./_generated/server";

export const getConversations = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const currentUserId = identity.subject;
    const allConversations = await ctx.db.query("conversations").collect();
    
    const myConversations = allConversations.filter((conv) => 
      conv.members.includes(currentUserId) && 
      !conv.deletedBy?.includes(currentUserId)
    );

    const conversationsWithDetails = await Promise.all(
      myConversations.map(async (conv) => {
        let name = "";
        let image = "";

        if (conv.isGroup) {
          name = conv.groupName || "Group Chat";
          image = "/group-placeholder.png"; // You can use a generic group icon URL here
        } else {
          const otherMemberId = conv.members.find((id) => id !== currentUserId);
          const otherUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", otherMemberId as string))
            .unique();
          name = otherUser?.name || "Unknown";
          image = otherUser?.image || "";
        }

        const allMessages = await ctx.db
          .query("messages")
          .withIndex("by_conversationId", (q) => q.eq("conversationId", conv._id))
          .collect();

        const visibleMessages = allMessages.filter((msg) => !msg.deletedBy?.includes(currentUserId));
        const unreadCount = visibleMessages.filter((msg) => msg.senderId !== currentUserId && !msg.isRead).length;
        const lastMessage = visibleMessages.length > 0 ? visibleMessages[visibleMessages.length - 1] : null;

        return {
          conversationId: conv._id,
          name,
          image,
          isGroup: conv.isGroup,
          membersCount: conv.members.length, // 👈 For displaying group count
          lastMessage,
          unreadCount,
          // We return "otherUser" object structure for compatibility with existing Sidebar code if needed, 
          // or we just use the flattened name/image we calculated above.
          otherUser: { name, image, lastSeen: Date.now() }, 
        };
      })
    );

    return conversationsWithDetails.sort((a, b) => {
      const timeA = a.lastMessage?._creationTime || 0;
      const timeB = b.lastMessage?._creationTime || 0;
      return timeB - timeA;
    });
  },
});