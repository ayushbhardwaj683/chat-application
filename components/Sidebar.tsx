"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { UserButton, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

const formatSidebarTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export default function Sidebar() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isGroupMode, setIsGroupMode] = useState(false); // 👈 Toggle Group Creation Mode
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  
  const router = useRouter();
  const { user: me } = useUser();

  const searchedUsers = useQuery(api.users.getUsers, { searchTerm });
  const recentConversations = useQuery(api.sidebar.getConversations);
  
  const startConversation = useMutation(api.conversations.createOrGetConversation);
  const createGroup = useMutation(api.conversations.createGroup);

  const handleStartChat = async (participantId: string) => {
    try {
      const conversationId = await startConversation({ participantId });
      router.push(`/?chat=${conversationId}`);
      setSearchTerm("");
    } catch (error) {
      console.error("Failed to start chat:", error);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedUsers.length === 0) return;
    try {
      const conversationId = await createGroup({ members: selectedUsers, name: groupName });
      router.push(`/?chat=${conversationId}`);
      setIsGroupMode(false);
      setGroupName("");
      setSelectedUsers([]);
    } catch (error) {
      console.error("Failed to create group:", error);
    }
  };

  const toggleUserSelection = (userId: string) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  return (
    <div className="w-full md:w-[30%] lg:w-96 h-full bg-[#111b21] flex flex-col border-r border-[#222d34]">
      {/* Header */}
      <div className="p-3 flex justify-between items-center bg-[#202c33] h-16">
        <div className="flex items-center gap-3">
          <UserButton appearance={{ elements: { userButtonAvatarBox: "w-10 h-10" } }} />
          {isGroupMode && <h2 className="text-[#e9edef] font-medium">New Group</h2>}
        </div>
        
        <div className="flex gap-3 text-[#aebac1]">
          {/* Group Toggle Button */}
          <button onClick={() => setIsGroupMode(!isGroupMode)} title="Create Group" className="hover:text-[#d1d7db] transition-colors">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </button>
        </div>
      </div>

      {/* Group Creation Inputs */}
      {isGroupMode && (
        <div className="p-3 bg-[#111b21] border-b border-[#222d34] flex flex-col gap-2">
          <input
            type="text"
            placeholder="Group Subject"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full bg-[#202c33] text-[#e9edef] px-4 py-2 rounded-lg focus:outline-none"
          />
          {selectedUsers.length > 0 && (
             <button 
              onClick={handleCreateGroup}
              className="bg-[#00a884] text-[#111b21] w-full py-2 rounded-lg font-bold hover:bg-[#008f6f]"
            >
              Create Group ({selectedUsers.length})
            </button>
          )}
        </div>
      )}

      {/* Search Bar */}
      {!isGroupMode && (
        <div className="p-2 border-b border-[#222d34] bg-[#111b21]">
          <div className="bg-[#202c33] rounded-lg flex items-center px-3 py-2">
            <input
              type="text"
              placeholder="Search or start new chat"
              className="w-full bg-transparent text-[#e9edef] placeholder-[#8696a0] focus:outline-none text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* List Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        
        {/* GROUP SELECTION MODE: Show all users with checkboxes */}
        {isGroupMode ? (
           searchedUsers?.map((user: any) => (
            <div 
              key={user._id} 
              onClick={() => toggleUserSelection(user.clerkId)} 
              className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${selectedUsers.includes(user.clerkId) ? 'bg-[#202c33]' : 'hover:bg-[#202c33]'}`}
            >
              <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${selectedUsers.includes(user.clerkId) ? 'bg-[#00a884] border-[#00a884]' : 'border-[#8696a0]'}`}>
                {selectedUsers.includes(user.clerkId) && <span className="text-white text-xs">✓</span>}
              </div>
              <img src={user.image} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
              <h3 className="font-normal text-[#e9edef] text-base">{user.name}</h3>
            </div>
          ))
        ) : (
          /* NORMAL MODE */
          searchTerm.length > 0 ? (
            /* Search Results */
            searchedUsers?.map((user: any) => (
              <div key={user._id} onClick={() => handleStartChat(user.clerkId)} className="flex items-center gap-3 p-3 hover:bg-[#202c33] cursor-pointer transition-colors">
                <img src={user.image} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
                <div className="flex-1 border-b border-[#222d34] pb-3 pt-1">
                  <h3 className="font-normal text-[#e9edef] text-base">{user.name}</h3>
                </div>
              </div>
            ))
          ) : (
            /* Recent Conversations */
            recentConversations?.map(({ conversationId, name, image, lastMessage, unreadCount, isGroup, membersCount }: any) => (
              <div key={conversationId} onClick={() => router.push(`/?chat=${conversationId}`)} className="flex items-center gap-3 p-3 hover:bg-[#202c33] cursor-pointer transition-colors">
                <img src={image || "/group-placeholder.png"} alt={name} className="w-12 h-12 rounded-full object-cover" />
                <div className="flex-1 border-b border-[#222d34] pb-3 pt-1 flex flex-col">
                  <div className="flex justify-between items-center">
                    <h3 className="font-normal text-[#e9edef] text-base flex items-center gap-2">
                      {name}
                      {/* Show member count for groups */}
                      {isGroup && <span className="text-xs text-[#8696a0] bg-[#202c33] px-1 rounded">Group ({membersCount})</span>}
                    </h3>
                    {lastMessage && (
                      <span className={`text-xs ${unreadCount > 0 ? "text-[#00a884]" : "text-[#8696a0]"}`}>
                        {formatSidebarTime(lastMessage._creationTime)}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-[#8696a0] text-sm truncate max-w-[200px]">
                      {lastMessage ? lastMessage.body : "No messages yet"}
                    </p>
                    {unreadCount > 0 && (
                      <span className="bg-[#00a884] text-[#111b21] text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}