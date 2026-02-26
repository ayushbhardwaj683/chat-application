"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Id } from "../convex/_generated/dataModel";
import { useRouter } from "next/navigation";

const EMOJIS = ['😀', '😂', '🥺', '😍', '🙏', '🔥', '👍', '❤️', '🎉', '✨', '😭', '😎', '🤔', '🙌', '💯'];
const REACTION_EMOJIS = ["👍", "❤", "😂", "😮", "😢"];

const isSingleEmoji = (text: string) => {
  const trimmed = text.trim();
  if (Array.from(trimmed).length !== 1) return false;
  const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}]+$/u;
  return emojiRegex.test(trimmed);
};

const getEmojiAnimation = (emoji: string) => {
  const e = emoji.trim();
  if (['❤️', '😍', '🔥', '💯', '🥺'].includes(e)) return 'animate-pulse';
  if (['😂', '😭', '😀', '😎', '🎉'].includes(e)) return 'animate-bounce';
  if (['✨'].includes(e)) return 'animate-spin';
  return 'hover:-translate-y-2 transition-transform duration-300';
};

const formatMessageTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isThisYear = date.getFullYear() === now.getFullYear();

  const timeOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  const dateOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const yearOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };

  if (isToday) return date.toLocaleTimeString([], timeOptions);
  if (isThisYear) return `${date.toLocaleDateString([], dateOptions)}, ${date.toLocaleTimeString([], timeOptions)}`;
  return `${date.toLocaleDateString([], yearOptions)}, ${date.toLocaleTimeString([], timeOptions)}`;
};

export default function ChatArea({ chatId }: { chatId: Id<"conversations"> }) {
  const { user } = useUser();
  const router = useRouter(); 
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false); 
  
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [hoveredMessageId, setHoveredMessageId] = useState<Id<"messages"> | null>(null);
  const [reactionPickerId, setReactionPickerId] = useState<Id<"messages"> | null>(null);

  const messages = useQuery(api.messages.getMessages, { conversationId: chatId });
  const sendMessage = useMutation(api.messages.sendMessage);
  const markAsRead = useMutation(api.messages.markAsRead);
  const toggleReaction = useMutation(api.messages.toggleReaction);
  
  const otherUser = useQuery(api.conversations.getConversationUser, { conversationId: chatId });
  
  const setTyping = useMutation(api.typing.setTyping);
  const isOtherUserTyping = useQuery(api.typing.getTypingStatus, { conversationId: chatId });

  const clearChat = useMutation(api.conversations.clearChat);
  const deleteChat = useMutation(api.conversations.deleteChat);

  useEffect(() => {
    if (chatId) {
      markAsRead({ conversationId: chatId });
    }
  }, [chatId, messages?.length, markAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    setIsMenuOpen(false); 
    setTyping({ conversationId: chatId, isTyping: true });
    if (typingTimeout) clearTimeout(typingTimeout);
    const timeout = setTimeout(() => {
      setTyping({ conversationId: chatId, isTyping: false });
    }, 2000);
    setTypingTimeout(timeout);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await sendMessage({ conversationId: chatId, body: newMessage.trim() });
      setNewMessage(""); 
      setShowEmojiPicker(false); 
      if (typingTimeout) clearTimeout(typingTimeout);
      setTyping({ conversationId: chatId, isTyping: false });
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    alert(`Document selected: ${file.name}\n\n(File storage backend integration needed to send files)`);
    e.target.value = "";
  };

  const handleReaction = async (messageId: Id<"messages">, emoji: string) => {
    await toggleReaction({ messageId, emoji });
    setReactionPickerId(null);
  };

  const handleCloseChat = () => {
    router.push("/");
  };

  const handleClearChat = async () => {
    if (confirm("Are you sure you want to clear all messages in this chat?")) {
      await clearChat({ conversationId: chatId });
      setIsMenuOpen(false);
    }
  };

  const handleDeleteChat = async () => {
    if (confirm("Are you sure you want to delete this chat entirely?")) {
      await deleteChat({ conversationId: chatId });
      router.push("/"); 
    }
  };

  if (messages === undefined || otherUser === undefined) {
    return <div className="flex-1 flex items-center justify-center bg-[#0b141a] text-[#8696a0]">Loading chat...</div>;
  }

  if (otherUser === null) {
    return <div className="flex-1 flex items-center justify-center bg-[#0b141a] text-[#8696a0]">Conversation not found</div>;
  }

  const isGroup = "isGroup" in otherUser ? otherUser.isGroup : false;
  const lastSeen = "lastSeen" in otherUser ? otherUser.lastSeen : 0;
  const isOnline = !isGroup && lastSeen && Date.now() - lastSeen < 60000;

  return (
    <div className="h-full w-full flex flex-col bg-[#0b141a] relative overflow-x-hidden">
      <div className="absolute inset-0 z-0 opacity-10" style={{ backgroundImage: "url('https://static.whatsapp.net/rsrc.php/v3/yl/r/r_Qx0Hn2qG8.png')" }}></div>

      <div className="h-16 bg-[#202c33] flex items-center justify-between px-3 border-l border-[#222d34] z-30 shrink-0 w-full">
        
        <div className="flex items-center gap-2 max-w-[80%]">
          <button onClick={handleCloseChat} className="md:hidden p-1 text-[#aebac1] hover:bg-[#2c3943] rounded-full transition-colors shrink-0" aria-label="Back to chats">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
          </button>

          <div className="flex items-center gap-3 overflow-hidden">
            {otherUser ? (
              <>
                <img src={otherUser.image || "/group-placeholder.png"} alt={otherUser.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                <div className="flex flex-col overflow-hidden">
                  <h2 className="text-[#e9edef] font-medium leading-tight truncate">{otherUser.name}</h2>
                  {isOtherUserTyping ? (
                    <span className="text-[#00a884] text-xs font-medium italic truncate">typing...</span>
                  ) : (
                    isOnline && (
                      <span className="text-[#8696a0] text-xs truncate">Online</span>
                    )
                  )}
                </div>
              </>
            ) : (
              <h2 className="text-[#e9edef] font-medium">Unknown User</h2>
            )}
          </div>
        </div>

        <div className="relative shrink-0">
          <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-[#aebac1] hover:bg-[#2c3943] rounded-full transition-colors focus:outline-none">
            <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M12,7c1.104,0,2-0.896,2-2c0-1.105-0.895-2-2-2c-1.104,0-2,0.894-2,2 C10,6.105,10.895,7,12,7z M12,9c-1.104,0-2,0.894-2,2c0,1.104,0.895,2,2,2c1.104,0,2-0.896,2-2C13.999,9.895,13.104,9,12,9z M12,15 c-1.104,0-2,0.894-2,2c0,1.104,0.895,2,2,2c1.104,0,2-0.896,2-2C13.999,15.894,13.104,15,12,15z"></path></svg>
          </button>

          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsMenuOpen(false)}></div>
              <div className="absolute right-0 top-full mt-2 w-48 bg-[#233138] rounded-md shadow-lg py-2 z-50 text-[#d1d7db] text-sm transform origin-top-right transition-all">
                <button type="button" onClick={() => { setIsMenuOpen(false); alert("Select message feature coming soon!"); }} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Select messages</button>
                <button type="button" onClick={handleCloseChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Close chat</button>
                <button type="button" onClick={handleClearChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Clear chat</button>
                <button type="button" onClick={handleDeleteChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors text-red-400 hover:text-red-500">Delete chat</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-2 z-10 custom-scrollbar w-full">
        {messages.length === 0 ? (
          <div className="text-center text-[#8696a0] mt-10 bg-[#202c33] mx-auto px-4 py-2 rounded-lg text-sm shadow-md">Say hello!</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const singleEmoji = isSingleEmoji(msg.body);
            const animationClass = singleEmoji ? getEmojiAnimation(msg.body) : '';

            const reactions = msg.reactions || [];
            const reactionCounts: Record<string, number> = {};
            reactions.forEach(r => { reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1; });

            return (
              <div 
                key={msg._id} 
                className={`relative group max-w-[85%] md:max-w-[70%] flex flex-col ${isMe ? "self-end" : "self-start"}`}
                onMouseEnter={() => setHoveredMessageId(msg._id)}
                onMouseLeave={() => setHoveredMessageId(null)}
              >

                <div className={`${singleEmoji ? "bg-transparent p-1" : `rounded-lg p-2 text-sm shadow-sm ${isMe ? "bg-[#005c4b] text-[#e9edef] rounded-tr-none" : "bg-[#202c33] text-[#e9edef] rounded-tl-none"}`}`}>
                  <p className={singleEmoji ? `text-6xl inline-block ${animationClass}` : "break-all whitespace-pre-wrap text-[#e9edef]"}>
                    {msg.body}
                  </p>
                  <span className={`text-[10px] select-none shrink-0 self-end mt-1 ${singleEmoji ? "text-[#8696a0] bg-[#111b21]/70 px-2 py-0.5 rounded-full backdrop-blur-sm" : "text-gray-400 ml-4"}`}>
                    {formatMessageTime(msg._creationTime)}
                  </span>
                </div>

                {Object.keys(reactionCounts).length > 0 && (
                  <div className={`absolute -bottom-4 ${isMe ? 'right-0' : 'left-0'} flex gap-1 bg-[#202c33] border border-[#0b141a] px-1.5 py-0.5 rounded-full shadow-md z-20`}>
                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                      <span key={emoji} className="text-[10px] text-[#e9edef]">{emoji} {count > 1 ? count : ''}</span>
                    ))}
                  </div>
                )}

                {hoveredMessageId === msg._id && (
                  <button 
                    onClick={() => setReactionPickerId(reactionPickerId === msg._id ? null : msg._id)}
                    className={`absolute top-1/2 -translate-y-1/2 ${isMe ? '-left-8' : '-right-8'} text-[#8696a0] hover:text-[#d1d7db] bg-[#202c33] p-1 rounded-full shadow-sm transition-opacity`}
                  >
                     <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
                  </button>
                )}

                {reactionPickerId === msg._id && (
                  <div className={`absolute -top-10 ${isMe ? 'right-0' : 'left-0'} bg-[#202c33] p-1.5 rounded-full shadow-xl flex gap-2 z-30 animate-in fade-in zoom-in duration-200`}>
                    {REACTION_EMOJIS.map(emoji => (
                      <button key={emoji} onClick={() => handleReaction(msg._id, emoji)} className="hover:scale-125 transition-transform text-lg">
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-[#202c33] px-4 py-3 z-10 shrink-0 w-full flex items-center gap-3 relative">

        {showEmojiPicker && (
          <div className="absolute bottom-full left-4 mb-2 bg-[#233138] border border-[#222d34] p-3 rounded-lg shadow-lg flex flex-wrap gap-2 w-[260px] z-50">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setNewMessage((prev) => prev + emoji);
                  inputRef.current?.focus();
                }}
                className="text-2xl hover:bg-[#111b21] p-1.5 rounded transition-colors flex items-center justify-center"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />

        <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0">
          <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M12,4l0,16 M4,12l16,0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
        </button>

        <div className="flex-1 bg-[#2a3942] rounded-full flex items-center px-4 py-2 min-w-0 shadow-sm">
          
          <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`${showEmojiPicker ? "text-[#00a884]" : "text-[#8696a0]"} hover:text-[#d1d7db] mr-3 transition-colors shrink-0`}>
            <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M9.153,11.603c0.795,0,1.439-0.879,1.439-1.962S9.948,7.679,9.153,7.679 S7.714,8.558,7.714,9.641S8.358,11.603,9.153,11.603z M5.949,12.965c-0.026-0.307-0.131,5.218,6.063,5.551 c6.066-0.25,6.066-5.551,6.066-5.551C12,14.381,5.949,12.965,5.949,12.965z M17.312,14.073c0,0-0.669,1.959-5.051,1.959 c-3.505,0-5.388-1.164-5.607-1.959C6.654,14.073,12.566,15.128,17.312,14.073z M14.846,11.603c0.795,0,1.439-0.879,1.439-1.962 s-0.644-1.962-1.439-1.962s-1.439,0.879-1.439,1.962S14.051,11.603,14.846,11.603z"></path></svg>
          </button>

          <form onSubmit={handleSendMessage} className="flex-1 flex items-center min-w-0 gap-2">

            {newMessage.trim().length > 0 ? (
              <button type="submit" className="text-[#00a884] hover:text-[#008f6f] transition-colors shrink-0 p-1" aria-label="Send message">
                <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845 L1.101,21.757z"></path></svg>
              </button>
            ) : (
              <button type="button" className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0 p-1" aria-label="Record voice message">
                <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M11.999,14.942c2.001,0,3.531-1.53,3.531-3.531V4.35c0-2.001-1.53-3.531-3.531-3.531 c-2.001,0-3.531,1.53-3.531,3.531v7.061C8.468,13.412,9.998,14.942,11.999,14.942z M18.237,11.412c0,3.531-2.942,6.002-6.237,6.002 s-6.237-2.471-6.237-6.002H3.761c0,4.001,3.178,7.297,7.061,7.885v3.884h2.354v-3.884c3.884-0.588,7.061-3.884,7.061-7.885 L18.237,11.412z"></path></svg>
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}