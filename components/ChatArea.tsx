// "use client";

// import { useState, useRef, useEffect } from "react";
// import { useQuery, useMutation } from "convex/react";
// import { api } from "../convex/_generated/api";
// import { useUser } from "@clerk/nextjs";
// import { Id } from "../convex/_generated/dataModel";
// import { useRouter } from "next/navigation";

// const EMOJIS = ['😀', '😂', '🥺', '😍', '🙏', '🔥', '👍', '❤️', '🎉', '✨', '😭', '😎', '🤔', '🙌', '💯'];
// const REACTION_EMOJIS = ["👍", "❤", "😂", "😮", "😢"];

// const isSingleEmoji = (text: string) => {
//   if (text.startsWith('data:audio/')) return false;
//   const trimmed = text.trim();

//   const clean = trimmed.replace(/[\uFE0F]/g, '');
//   if (Array.from(clean).length !== 1) return false;
//   const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}]+$/u;
//   return emojiRegex.test(clean);
// };

// const isMultipleEmoji = (text: string) => {
//   if (text.startsWith('data:audio/')) return false;
//   const trimmed = text.trim();
//   const clean = trimmed.replace(/[\uFE0F]/g, '');
//   const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u;
//   if (!emojiRegex.test(clean)) return false;
//   const count = Array.from(clean.replace(/\s/g, '')).length;
//   return count > 1 && count <= 3;
// };

// const getEmojiAnimation = (emoji: string) => {
//   const e = emoji.trim();
//   if (['❤️', '😍', '🔥', '💯', '🥺'].includes(e)) return 'animate-pulse';
//   if (['😂', '😭', '😀', '😎', '🎉'].includes(e)) return 'animate-bounce';
//   if (['✨'].includes(e)) return 'animate-spin';
//   return 'hover:-translate-y-2 transition-transform duration-300';
// };

// const formatMessageTime = (timestamp: number) => {
//   const date = new Date(timestamp);
//   const now = new Date();
//   const isToday = date.toDateString() === now.toDateString();
//   const isThisYear = date.getFullYear() === now.getFullYear();

//   const timeOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
//   const dateOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
//   const yearOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };

//   if (isToday) return date.toLocaleTimeString([], timeOptions);
//   if (isThisYear) return `${date.toLocaleDateString([], dateOptions)}, ${date.toLocaleTimeString([], timeOptions)}`;
//   return `${date.toLocaleDateString([], yearOptions)}, ${date.toLocaleTimeString([], timeOptions)}`;
// };

// const formatRecordingTime = (seconds: number) => {
//   const mins = Math.floor(seconds / 60);
//   const secs = seconds % 60;
//   return `${mins}:${secs.toString().padStart(2, '0')}`;
// };

// const AnimatedEmoji = ({ emoji, size = "large" }: { emoji: string; size?: "large" | "picker" | "reaction" | "tiny" }) => {
//   const [imgError, setImgError] = useState(false);

//   const hex = Array.from(emoji)
//     .map(c => c.codePointAt(0)?.toString(16))
//     .filter(Boolean)
//     .join('_');

//   if (imgError || !hex) {
//     if (size === "large") {
//       return <p className={`text-6xl inline-block ${getEmojiAnimation(emoji)}`}>{emoji}</p>;
//     }
//     return <span>{emoji}</span>;
//   }

//   const sizeClasses = {
//     large: "w-20 h-20 drop-shadow-lg",
//     picker: "w-8 h-8",
//     reaction: "w-7 h-7",
//     tiny: "w-3.5 h-3.5",
//   };

//   return (
//     <img
//       src={`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex}/512.webp`}
//       alt={emoji}
//       className={`${sizeClasses[size]} object-contain`}
//       onError={() => setImgError(true)}
//     />
//   );
// };

// export default function ChatArea({ chatId }: { chatId: Id<"conversations"> }) {
//   const { user } = useUser();
//   const router = useRouter(); 
//   const [newMessage, setNewMessage] = useState("");
//   const messagesEndRef = useRef<HTMLDivElement>(null);

//   const inputRef = useRef<HTMLInputElement>(null);
//   const fileInputRef = useRef<HTMLInputElement>(null);
  
//   const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
//   const [isMenuOpen, setIsMenuOpen] = useState(false); 
  
//   const [showEmojiPicker, setShowEmojiPicker] = useState(false);

//   const [reactionPickerId, setReactionPickerId] = useState<Id<"messages"> | null>(null);

//   // Voice recording states
//   const [isRecording, setIsRecording] = useState(false);
//   const [recordingTime, setRecordingTime] = useState(0);
//   const mediaRecorderRef = useRef<MediaRecorder | null>(null);
//   const audioChunksRef = useRef<Blob[]>([]);
//   const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

//   const messages = useQuery(api.messages.getMessages, { conversationId: chatId });
//   const sendMessage = useMutation(api.messages.sendMessage);
//   const markAsRead = useMutation(api.messages.markAsRead);
//   const toggleReaction = useMutation(api.messages.toggleReaction);
  
//   const otherUser = useQuery(api.conversations.getConversationUser, { conversationId: chatId });
  
//   const setTyping = useMutation(api.typing.setTyping);
//   const isOtherUserTyping = useQuery(api.typing.getTypingStatus, { conversationId: chatId });

//   const clearChat = useMutation(api.conversations.clearChat);
//   const deleteChat = useMutation(api.conversations.deleteChat);

//   useEffect(() => {
//     if (chatId) {
//       markAsRead({ conversationId: chatId });
//     }
//   }, [chatId, messages?.length, markAsRead]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages]);

//   const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     setNewMessage(e.target.value);
//     setIsMenuOpen(false); 
//     setTyping({ conversationId: chatId, isTyping: true });
//     if (typingTimeout) clearTimeout(typingTimeout);
//     const timeout = setTimeout(() => {
//       setTyping({ conversationId: chatId, isTyping: false });
//     }, 2000);
//     setTypingTimeout(timeout);
//   };

//   const handleSendMessage = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!newMessage.trim()) return;

//     try {
//       await sendMessage({ conversationId: chatId, body: newMessage.trim() });
//       setNewMessage(""); 
//       setShowEmojiPicker(false); 
//       if (typingTimeout) clearTimeout(typingTimeout);
//       setTyping({ conversationId: chatId, isTyping: false });
//     } catch (error) {
//       console.error("Failed to send message:", error);
//     }
//   };

//   const startRecording = async () => {
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
//       const mediaRecorder = new MediaRecorder(stream);
//       mediaRecorderRef.current = mediaRecorder;
//       audioChunksRef.current = [];

//       mediaRecorder.ondataavailable = (e) => {
//         if (e.data.size > 0) audioChunksRef.current.push(e.data);
//       };

//       mediaRecorder.onstop = async () => {
//         const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
//         const reader = new FileReader();
//         reader.readAsDataURL(audioBlob);
//         reader.onloadend = async () => {
//           const base64AudioMessage = reader.result as string;
//           try {
//             await sendMessage({ conversationId: chatId, body: base64AudioMessage });
//           } catch (error) {
//             console.error("Failed to send voice message:", error);
//           }
//         };
//         stream.getTracks().forEach(track => track.stop());
//       };

//       mediaRecorder.start();
//       setIsRecording(true);
//       setRecordingTime(0);
//       timerIntervalRef.current = setInterval(() => {
//         setRecordingTime(prev => prev + 1);
//       }, 1000);
//     } catch (error) {
//       console.error("Error accessing microphone:", error);
//       alert("Microphone access is required to send voice messages.");
//     }
//   };

//   const stopRecording = () => {
//     if (mediaRecorderRef.current && isRecording) {
//       mediaRecorderRef.current.stop();
//       setIsRecording(false);
//       if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
//     }
//   };

//   const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     alert(`Document selected: ${file.name}\n\n(File storage backend integration needed to send files)`);
//     e.target.value = "";
//   };

//   const handleReaction = async (messageId: Id<"messages">, emoji: string) => {
//     await toggleReaction({ messageId, emoji });
//     setReactionPickerId(null);
//   };

//   const handleCloseChat = () => {
//     router.push("/");
//   };

//   const handleClearChat = async () => {
//     if (confirm("Are you sure you want to clear all messages in this chat?")) {
//       await clearChat({ conversationId: chatId });
//       setIsMenuOpen(false);
//     }
//   };

//   const handleDeleteChat = async () => {
//     if (confirm("Are you sure you want to delete this chat entirely?")) {
//       await deleteChat({ conversationId: chatId });
//       router.push("/"); 
//     }
//   };

//   if (messages === undefined || otherUser === undefined) {
//     return <div className="flex-1 flex items-center justify-center bg-[#0b141a] text-[#8696a0]">Loading chat...</div>;
//   }

//   if (otherUser === null) {
//     return <div className="flex-1 flex items-center justify-center bg-[#0b141a] text-[#8696a0]">Conversation not found</div>;
//   }

//   const isGroup = "isGroup" in otherUser ? otherUser.isGroup : false;
//   const lastSeen = "lastSeen" in otherUser ? otherUser.lastSeen : 0;
//   const isOnline = !isGroup && lastSeen && Date.now() - lastSeen < 60000;

//   return (
//     <div className="h-full w-full flex flex-col bg-[#0b141a] relative overflow-x-hidden">
//       <div className="absolute inset-0 z-0 opacity-10" style={{ backgroundImage: "url('https://static.whatsapp.net/rsrc.php/v3/yl/r/r_Qx0Hn2qG8.png')" }}></div>

//       <div className="h-16 bg-[#202c33] flex items-center justify-between px-3 border-l border-[#222d34] z-30 shrink-0 w-full">
        
//         <div className="flex items-center gap-2 max-w-[80%]">
//           <button onClick={handleCloseChat} className="md:hidden p-1 text-[#aebac1] hover:bg-[#2c3943] rounded-full transition-colors shrink-0" aria-label="Back to chats">
//             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
//           </button>

//           <div className="flex items-center gap-3 overflow-hidden">
//             {otherUser ? (
//               <>
//                 {otherUser.image ? (
//                   <img src={otherUser.image} alt={otherUser.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
//                 ) : isGroup ? (
//                   <div className="w-10 h-10 rounded-full bg-[#dfe5e7] flex items-center justify-center shrink-0">
//                     <svg viewBox="0 0 24 24" width="28" height="28" fill="#8696a0">
//                       <path d="M12 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-6.5 0c1.38 0 2.5-1.12 2.5-2.5S6.88 6 5.5 6 3 7.12 3 8.5 4.12 11 5.5 11zm13 0c1.38 0 2.5-1.12 2.5-2.5S19.88 6 18.5 6 16 7.12 16 8.5 17.12 11 18.5 11zM12 13c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm-6.5 1.5c-1.3 0-3.34.65-4.5 1.95V19h3v-2.5c0-.85.34-1.74 1.5-2.5zm13 0c1.16.76 1.5 1.65 1.5 2.5V19h3v-2.55c-1.16-1.3-3.2-1.95-4.5-1.95z"/>
//                     </svg>
//                   </div>
//                 ) : (
//                   <div className="w-10 h-10 rounded-full bg-[#dfe5e7] flex items-center justify-center shrink-0">
//                     <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
//                       <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
//                     </svg>
//                   </div>
//                 )}
//                 <div className="flex flex-col overflow-hidden">
//                   <h2 className="text-[#e9edef] font-medium leading-tight truncate">{otherUser.name}</h2>
//                   {isOtherUserTyping ? (
//                     <span className="text-[#00a884] text-xs font-medium italic truncate">typing...</span>
//                   ) : (
//                     isOnline && (
//                       <span className="text-[#8696a0] text-xs truncate">Online</span>
//                     )
//                   )}
//                 </div>
//               </>
//             ) : (
//               <h2 className="text-[#e9edef] font-medium">Unknown User</h2>
//             )}
//           </div>
//         </div>

//         <div className="relative shrink-0">
//           <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-[#aebac1] hover:bg-[#2c3943] rounded-full transition-colors focus:outline-none">
//             <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M12,7c1.104,0,2-0.896,2-2c0-1.105-0.895-2-2-2c-1.104,0-2,0.894-2,2 C10,6.105,10.895,7,12,7z M12,9c-1.104,0-2,0.894-2,2c0,1.104,0.895,2,2,2c1.104,0,2-0.896,2-2C13.999,9.895,13.104,9,12,9z M12,15 c-1.104,0-2,0.894-2,2c0,1.104,0.895,2,2,2c1.104,0,2-0.896,2-2C13.999,15.894,13.104,15,12,15z"></path></svg>
//           </button>

//           {isMenuOpen && (
//             <>
//               <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsMenuOpen(false)}></div>
//               <div className="absolute right-0 top-full mt-2 w-48 bg-[#233138] rounded-md shadow-lg py-2 z-50 text-[#d1d7db] text-sm transform origin-top-right transition-all">
//                 <button type="button" onClick={() => { setIsMenuOpen(false); alert("Select message feature coming soon!"); }} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Select messages</button>
//                 <button type="button" onClick={handleCloseChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Close chat</button>
//                 <button type="button" onClick={handleClearChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors">Clear chat</button>
//                 <button type="button" onClick={handleDeleteChat} className="w-full text-left px-5 py-3 hover:bg-[#111b21] transition-colors text-red-400 hover:text-red-500">Delete chat</button>
//               </div>
//             </>
//           )}
//         </div>
//       </div>

//       <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-2 z-10 custom-scrollbar w-full">
//         {messages.length === 0 ? (
//           <div className="text-center text-[#8696a0] mt-10 bg-[#202c33] mx-auto px-4 py-2 rounded-lg text-sm shadow-md">Say hello!</div>
//         ) : (
//           messages.map((msg) => {
//             const isMe = msg.senderId === user?.id;
//             const singleEmoji = isSingleEmoji(msg.body);
//             const multiEmoji = isMultipleEmoji(msg.body);
//             const isAudio = msg.body.startsWith('data:audio/');
//             const isAnyEmojiOnly = (singleEmoji || multiEmoji) && !isAudio;

//             const reactions = msg.reactions || [];
//             const reactionCounts: Record<string, number> = {};
//             reactions.forEach(r => { reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1; });

//             return (
//               <div 
//                 key={msg._id} 
//                 className={`relative group max-w-[85%] md:max-w-[70%] flex flex-col ${isMe ? "self-end" : "self-start"}`}
//               >

//                 <div className={`${isAnyEmojiOnly ? "bg-transparent p-1" : `rounded-lg p-2 text-sm shadow-sm ${isMe ? "bg-[#005c4b] text-[#e9edef] rounded-tr-none" : "bg-[#202c33] text-[#e9edef] rounded-tl-none"}`}`}>
                  
//                   {isAudio ? (
//                     <audio controls src={msg.body} className="max-w-[200px] md:max-w-[250px] h-10 outline-none" />
//                   ) : singleEmoji ? (
//                     <AnimatedEmoji emoji={msg.body.trim()} size="large" />
//                   ) : multiEmoji ? (
//                     <p className="text-5xl inline-block tracking-widest break-all whitespace-pre-wrap drop-shadow-sm">
//                       {msg.body}
//                     </p>
//                   ) : (
//                     <p className="break-all whitespace-pre-wrap text-[#e9edef]">
//                       {msg.body}
//                     </p>
//                   )}

//                   <span className={`text-[10px] select-none shrink-0 flex items-center justify-end mt-1 ${isAnyEmojiOnly ? "text-[#8696a0] bg-[#111b21]/70 px-2 py-0.5 rounded-full backdrop-blur-sm self-end" : "text-gray-400 ml-4"}`}>
//                     {formatMessageTime(msg._creationTime)}
//                     {isMe && (
//                       <span className="ml-1 flex items-center">
//                         {(msg as any).isRead ? (
//                           <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#53bdeb]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.172-.31l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.72a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185a.32.32 0 0 0 .484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"></path></svg>
//                         ) : isOnline ? (
//                           <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#8696a0]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.172-.31l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.72a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185a.32.32 0 0 0 .484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"></path></svg>
//                         ) : (
//                           <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#8696a0]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51z"></path></svg>
//                         )}
//                       </span>
//                     )}
//                   </span>
//                 </div>

//                 {Object.keys(reactionCounts).length > 0 && (
//                   <div className={`absolute -bottom-4 ${isMe ? 'right-0' : 'left-0'} flex items-center gap-1.5 bg-[#202c33] border border-[#0b141a] px-2 py-0.5 rounded-full shadow-md z-20`}>
//                     {Object.entries(reactionCounts).map(([emoji, count]) => (
//                       <span key={emoji} className="text-[10px] text-[#e9edef] flex items-center gap-1">
//                         <AnimatedEmoji emoji={emoji} size="tiny" />
//                         {count > 1 ? count : ''}
//                       </span>
//                     ))}
//                   </div>
//                 )}

//                 <button 
//                   onClick={() => setReactionPickerId(reactionPickerId === msg._id ? null : msg._id)}
//                   className={`absolute top-1/2 -translate-y-1/2 ${isMe ? '-left-8' : '-right-8'} text-[#8696a0] hover:text-[#d1d7db] bg-[#202c33] p-1 rounded-full shadow-sm transition-all duration-200 ${reactionPickerId === msg._id ? 'opacity-100 visible' : 'opacity-0 invisible group-hover:opacity-100 group-hover:visible'}`}
//                 >
//                     <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
//                 </button>

//                 {reactionPickerId === msg._id && (
//                   <div className={`absolute -top-11 ${isMe ? 'right-0' : 'left-0'} bg-[#202c33] p-1.5 rounded-full shadow-xl flex items-center gap-2 z-30 animate-in fade-in zoom-in duration-200`}>
//                     {REACTION_EMOJIS.map(emoji => (
//                       <button key={emoji} onClick={() => handleReaction(msg._id, emoji)} className="hover:scale-125 transition-transform flex items-center justify-center">
//                         <AnimatedEmoji emoji={emoji} size="reaction" />
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             );
//           })
//         )}
//         <div ref={messagesEndRef} />
//       </div>

//       <div className="bg-[#202c33] px-4 py-3 z-10 shrink-0 w-full flex items-center gap-3 relative">

//         {showEmojiPicker && (
//           <div className="absolute bottom-full left-4 mb-2 bg-[#233138] border border-[#222d34] p-3 rounded-lg shadow-lg flex flex-wrap gap-2 w-[260px] z-50">
//             {EMOJIS.map((emoji) => (
//               <button
//                 key={emoji}
//                 type="button"
//                 onClick={() => {
//                   setNewMessage((prev) => prev + emoji);
//                   inputRef.current?.focus();
//                 }}
//                 className="hover:bg-[#111b21] p-1.5 rounded transition-colors flex items-center justify-center"
//               >
//                 <AnimatedEmoji emoji={emoji} size="picker" />
//               </button>
//             ))}
//           </div>
//         )}

//         <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />

//         <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0">
//           <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M12,4l0,16 M4,12l16,0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
//         </button>

//         <div className="flex-1 bg-[#2a3942] rounded-full flex items-center px-4 py-2 min-w-0 shadow-sm">
          
//           {!isRecording && (
//             <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`${showEmojiPicker ? "text-[#00a884]" : "text-[#8696a0]"} hover:text-[#d1d7db] mr-3 transition-colors shrink-0`}>
//               <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M9.153,11.603c0.795,0,1.439-0.879,1.439-1.962S9.948,7.679,9.153,7.679 S7.714,8.558,7.714,9.641S8.358,11.603,9.153,11.603z M5.949,12.965c-0.026-0.307-0.131,5.218,6.063,5.551 c6.066-0.25,6.066-5.551,6.066-5.551C12,14.381,5.949,12.965,5.949,12.965z M17.312,14.073c0,0-0.669,1.959-5.051,1.959 c-3.505,0-5.388-1.164-5.607-1.959C6.654,14.073,12.566,15.128,17.312,14.073z M14.846,11.603c0.795,0,1.439-0.879,1.439-1.962 s-0.644-1.962-1.439-1.962s-1.439,0.879-1.439,1.962S14.051,11.603,14.846,11.603z"></path></svg>
//             </button>
//           )}

//           <form onSubmit={handleSendMessage} className="flex-1 flex items-center min-w-0 gap-2">
            
//             {isRecording ? (
//               <div className="flex-1 flex items-center text-[#e9edef] animate-pulse">
//                 <div className="w-2.5 h-2.5 bg-red-500 rounded-full mr-3 animate-bounce"></div>
//                 Recording... {formatRecordingTime(recordingTime)}
//               </div>
//             ) : (
//               <input 
//                 ref={inputRef}
//                 type="text" 
//                 value={newMessage} 
//                 onChange={handleInputChange} 
//                 placeholder="Type a message" 
//                 className="flex-1 bg-transparent text-[#e9edef] placeholder-[#8696a0] focus:outline-none min-w-0" 
//               />
//             )}

//             {newMessage.trim().length > 0 ? (
//               <button type="submit" className="text-[#00a884] hover:text-[#008f6f] transition-colors shrink-0 p-1" aria-label="Send message">
//                 <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845 L1.101,21.757z"></path></svg>
//               </button>
//             ) : isRecording ? (
//               <button type="button" onClick={stopRecording} className="text-red-500 hover:text-red-400 transition-colors shrink-0 p-1 bg-red-500/10 rounded-full" aria-label="Stop and send recording">
//                 <svg viewBox="0 0 24 24" height="24" width="24" fill="currentColor"><path d="M8 8h8v8H8z"/></svg>
//               </button>
//             ) : (
//               <button type="button" onClick={startRecording} className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0 p-1" aria-label="Record voice message">
//                 <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M11.999,14.942c2.001,0,3.531-1.53,3.531-3.531V4.35c0-2.001-1.53-3.531-3.531-3.531 c-2.001,0-3.531,1.53-3.531,3.531v7.061C8.468,13.412,9.998,14.942,11.999,14.942z M18.237,11.412c0,3.531-2.942,6.002-6.237,6.002 s-6.237-2.471-6.237-6.002H3.761c0,4.001,3.178,7.297,7.061,7.885v3.884h2.354v-3.884c3.884-0.588,7.061-3.884,7.061-7.885 L18.237,11.412z"></path></svg>
//               </button>
//             )}
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }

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
  if (text.startsWith('data:audio/')) return false;
  const trimmed = text.trim();

  const clean = trimmed.replace(/[\uFE0F]/g, '');
  if (Array.from(clean).length !== 1) return false;
  const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}]+$/u;
  return emojiRegex.test(clean);
};

const isMultipleEmoji = (text: string) => {
  if (text.startsWith('data:audio/')) return false;
  const trimmed = text.trim();
  const clean = trimmed.replace(/[\uFE0F]/g, '');
  const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u;
  if (!emojiRegex.test(clean)) return false;
  const count = Array.from(clean.replace(/\s/g, '')).length;
  return count > 1 && count <= 3;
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

const formatRecordingTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const AnimatedEmoji = ({ emoji, size = "large" }: { emoji: string; size?: "large" | "picker" | "reaction" | "tiny" }) => {
  const [imgError, setImgError] = useState(false);

  const hex = Array.from(emoji)
    .map(c => c.codePointAt(0)?.toString(16))
    .filter(Boolean)
    .join('_');

  if (imgError || !hex) {
    if (size === "large") {
      return <p className={`text-6xl inline-block ${getEmojiAnimation(emoji)}`}>{emoji}</p>;
    }
    return <span>{emoji}</span>;
  }

  const sizeClasses = {
    large: "w-20 h-20 drop-shadow-lg",
    picker: "w-8 h-8",
    reaction: "w-7 h-7",
    tiny: "w-3.5 h-3.5",
  };

  return (
    <img
      src={`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex}/512.webp`}
      alt={emoji}
      className={`${sizeClasses[size]} object-contain`}
      onError={() => setImgError(true)}
    />
  );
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

  const [reactionPickerId, setReactionPickerId] = useState<Id<"messages"> | null>(null);

  // Search States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Id<"messages">[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(-1);

  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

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

  // Handle Search Logic
  useEffect(() => {
    if (!searchQuery.trim() || !messages) {
      setSearchResults([]);
      setCurrentSearchIndex(-1);
      return;
    }
    const lowerQuery = searchQuery.toLowerCase();
    const results = messages
      .filter(m => !m.body.startsWith('data:audio/') && m.body.toLowerCase().includes(lowerQuery))
      .map(m => m._id);
    
    setSearchResults(results);
    if (results.length > 0) {
      setCurrentSearchIndex(results.length - 1); // Start at most recent message match
    } else {
      setCurrentSearchIndex(-1);
    }
  }, [searchQuery, messages]);

  // Scroll to targeted search message
  useEffect(() => {
    if (currentSearchIndex >= 0 && searchResults.length > 0 && isSearchOpen) {
      const msgId = searchResults[currentSearchIndex];
      const element = document.getElementById(`message-${msgId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (!isSearchOpen && messages) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [currentSearchIndex, searchResults, isSearchOpen, messages]);

  const handleSearchUp = () => {
    if (currentSearchIndex > 0) {
      setCurrentSearchIndex(prev => prev - 1);
    }
  };

  const handleSearchDown = () => {
    if (currentSearchIndex < searchResults.length - 1) {
      setCurrentSearchIndex(prev => prev + 1);
    }
  };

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
      if (isSearchOpen) setIsSearchOpen(false);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64AudioMessage = reader.result as string;
          try {
            await sendMessage({ conversationId: chatId, body: base64AudioMessage });
          } catch (error) {
            console.error("Failed to send voice message:", error);
          }
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert("Microphone access is required to send voice messages.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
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
                {otherUser.image ? (
                  <img src={otherUser.image} alt={otherUser.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                ) : isGroup ? (
                  <div className="w-10 h-10 rounded-full bg-[#dfe5e7] flex items-center justify-center shrink-0">
                    {/* UPDATED: Hollow group outline logo matching your provided image */}
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#8696a0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#dfe5e7] flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                    </svg>
                  </div>
                )}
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

        <div className="relative shrink-0 flex items-center gap-1">
          {/* Search Icon Button */}
          <button type="button" onClick={() => { setIsSearchOpen(!isSearchOpen); setSearchQuery(""); }} className="p-2 text-[#aebac1] hover:bg-[#2c3943] rounded-full transition-colors focus:outline-none" aria-label="Search Messages">
            <svg viewBox="0 0 24 24" height="24" width="24" fill="currentColor"><path d="M15.009 13.805h-.636l-.22-.219a5.184 5.184 0 0 0 1.256-3.386 5.207 5.207 0 1 0-5.207 5.208 5.183 5.183 0 0 0 3.385-1.255l.221.22v.635l4.004 3.999 1.194-1.195-3.997-4.007zm-5.608 0a3.605 3.605 0 1 1 0-7.21 3.605 3.605 0 0 1 0 7.21z"></path></svg>
          </button>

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

      {/* Message Search Bar UI */}
      {isSearchOpen && (
        <div className="bg-[#202c33] flex items-center px-4 py-2 gap-3 border-b border-[#222d34] z-20 shrink-0 shadow-md animate-in slide-in-from-top-4 duration-200">
          <input
            type="text"
            placeholder="Search chat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            className="flex-1 bg-[#2a3942] text-[#e9edef] placeholder-[#8696a0] px-4 py-1.5 rounded-lg focus:outline-none text-sm"
          />
          <span className="text-[#8696a0] text-sm min-w-[40px] text-center shrink-0">
            {searchResults.length > 0 ? `${currentSearchIndex + 1}/${searchResults.length}` : '0/0'}
          </span>
          <div className="flex gap-1 shrink-0">
            {/* UP: Goes backwards in time to older messages */}
            <button type="button" onClick={handleSearchUp} disabled={searchResults.length === 0 || currentSearchIndex <= 0} className="p-1.5 text-[#8696a0] hover:text-[#d1d7db] hover:bg-[#2c3943] rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M18.2 13.3L12 7l-6.2 6.3c-.2.2-.3.4-.3.7s.1.5.3.7c.2.2.4.3.7.3h11c.3 0 .5-.1.7-.3.2-.2.3-.5.3-.7s-.1-.5-.3-.7z"/></svg>
            </button>
            {/* DOWN: Goes forwards in time to newer messages */}
            <button type="button" onClick={handleSearchDown} disabled={searchResults.length === 0 || currentSearchIndex >= searchResults.length - 1} className="p-1.5 text-[#8696a0] hover:text-[#d1d7db] hover:bg-[#2c3943] rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M5.8 9.7L12 16l6.2-6.3c.2-.2.3-.4.3-.7s-.1-.5-.3-.7c-.2-.2-.4-.3-.7-.3h-11c-.3 0-.5.1-.7.3-.2.2-.3.5-.3.7s.1.5.3.7z"/></svg>
            </button>
            {/* CLOSE SEARCH */}
            <button type="button" onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="p-1.5 text-[#8696a0] hover:text-[#d1d7db] hover:bg-[#2c3943] rounded transition-colors ml-1">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"/></svg>
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-2 z-10 custom-scrollbar w-full">
        {messages.length === 0 ? (
          <div className="text-center text-[#8696a0] mt-10 bg-[#202c33] mx-auto px-4 py-2 rounded-lg text-sm shadow-md">Say hello!</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const singleEmoji = isSingleEmoji(msg.body);
            const multiEmoji = isMultipleEmoji(msg.body);
            const isAudio = msg.body.startsWith('data:audio/');
            const isAnyEmojiOnly = (singleEmoji || multiEmoji) && !isAudio;

            const isSearchTarget = isSearchOpen && searchResults.length > 0 && searchResults[currentSearchIndex] === msg._id;

            const reactions = msg.reactions || [];
            const reactionCounts: Record<string, number> = {};
            reactions.forEach(r => { reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1; });

            return (
              <div 
                key={msg._id} 
                id={`message-${msg._id}`}
                className={`relative group max-w-[85%] md:max-w-[70%] flex flex-col ${isMe ? "self-end" : "self-start"} ${isSearchTarget ? "ring-2 ring-[#00a884] shadow-[0_0_15px_rgba(0,168,132,0.2)] rounded-lg transition-shadow duration-300" : ""}`}
              >

                <div className={`${isAnyEmojiOnly ? "bg-transparent p-1" : `rounded-lg p-2 text-sm shadow-sm ${isMe ? "bg-[#005c4b] text-[#e9edef] rounded-tr-none" : "bg-[#202c33] text-[#e9edef] rounded-tl-none"}`}`}>
                  
                  {isAudio ? (
                    <audio controls src={msg.body} className="max-w-[200px] md:max-w-[250px] h-10 outline-none" />
                  ) : singleEmoji ? (
                    <AnimatedEmoji emoji={msg.body.trim()} size="large" />
                  ) : multiEmoji ? (
                    <p className="text-5xl inline-block tracking-widest break-all whitespace-pre-wrap drop-shadow-sm">
                      {msg.body}
                    </p>
                  ) : (
                    <p className="break-all whitespace-pre-wrap text-[#e9edef]">
                      {msg.body}
                    </p>
                  )}

                  <span className={`text-[10px] select-none shrink-0 flex items-center justify-end mt-1 ${isAnyEmojiOnly ? "text-[#8696a0] bg-[#111b21]/70 px-2 py-0.5 rounded-full backdrop-blur-sm self-end" : "text-gray-400 ml-4"}`}>
                    {formatMessageTime(msg._creationTime)}
                    {isMe && (
                      <span className="ml-1 flex items-center">
                        {(msg as any).isRead ? (
                          <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#53bdeb]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.172-.31l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.72a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185a.32.32 0 0 0 .484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"></path></svg>
                        ) : isOnline ? (
                          <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#8696a0]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.172-.31l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.72a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185a.32.32 0 0 0 .484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"></path></svg>
                        ) : (
                          <svg viewBox="0 0 16 15" width="16" height="15" className="text-[#8696a0]"><path fill="currentColor" d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267a.32.32 0 0 0 .484-.034l6.272-8.048a.366.366 0 0 0-.064-.51z"></path></svg>
                        )}
                      </span>
                    )}
                  </span>
                </div>

                {Object.keys(reactionCounts).length > 0 && (
                  <div className={`absolute -bottom-4 ${isMe ? 'right-0' : 'left-0'} flex items-center gap-1.5 bg-[#202c33] border border-[#0b141a] px-2 py-0.5 rounded-full shadow-md z-20`}>
                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                      <span key={emoji} className="text-[10px] text-[#e9edef] flex items-center gap-1">
                        <AnimatedEmoji emoji={emoji} size="tiny" />
                        {count > 1 ? count : ''}
                      </span>
                    ))}
                  </div>
                )}

                <button 
                  onClick={() => setReactionPickerId(reactionPickerId === msg._id ? null : msg._id)}
                  className={`absolute top-1/2 -translate-y-1/2 ${isMe ? '-left-8' : '-right-8'} text-[#8696a0] hover:text-[#d1d7db] bg-[#202c33] p-1 rounded-full shadow-sm transition-all duration-200 ${reactionPickerId === msg._id ? 'opacity-100 visible' : 'opacity-0 invisible group-hover:opacity-100 group-hover:visible'}`}
                >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
                </button>

                {reactionPickerId === msg._id && (
                  <div className={`absolute -top-11 ${isMe ? 'right-0' : 'left-0'} bg-[#202c33] p-1.5 rounded-full shadow-xl flex items-center gap-2 z-30 animate-in fade-in zoom-in duration-200`}>
                    {REACTION_EMOJIS.map(emoji => (
                      <button key={emoji} onClick={() => handleReaction(msg._id, emoji)} className="hover:scale-125 transition-transform flex items-center justify-center">
                        <AnimatedEmoji emoji={emoji} size="reaction" />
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
                className="hover:bg-[#111b21] p-1.5 rounded transition-colors flex items-center justify-center"
              >
                <AnimatedEmoji emoji={emoji} size="picker" />
              </button>
            ))}
          </div>
        )}

        <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />

        <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0">
          <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M12,4l0,16 M4,12l16,0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
        </button>

        <div className="flex-1 bg-[#2a3942] rounded-full flex items-center px-4 py-2 min-w-0 shadow-sm">
          
          {!isRecording && (
            <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`${showEmojiPicker ? "text-[#00a884]" : "text-[#8696a0]"} hover:text-[#d1d7db] mr-3 transition-colors shrink-0`}>
              <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" className="" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M9.153,11.603c0.795,0,1.439-0.879,1.439-1.962S9.948,7.679,9.153,7.679 S7.714,8.558,7.714,9.641S8.358,11.603,9.153,11.603z M5.949,12.965c-0.026-0.307-0.131,5.218,6.063,5.551 c6.066-0.25,6.066-5.551,6.066-5.551C12,14.381,5.949,12.965,5.949,12.965z M17.312,14.073c0,0-0.669,1.959-5.051,1.959 c-3.505,0-5.388-1.164-5.607-1.959C6.654,14.073,12.566,15.128,17.312,14.073z M14.846,11.603c0.795,0,1.439-0.879,1.439-1.962 s-0.644-1.962-1.439-1.962s-1.439,0.879-1.439,1.962S14.051,11.603,14.846,11.603z"></path></svg>
            </button>
          )}

          <form onSubmit={handleSendMessage} className="flex-1 flex items-center min-w-0 gap-2">
            
            {isRecording ? (
              <div className="flex-1 flex items-center text-[#e9edef] animate-pulse">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full mr-3 animate-bounce"></div>
                Recording... {formatRecordingTime(recordingTime)}
              </div>
            ) : (
              <input 
                ref={inputRef}
                type="text" 
                value={newMessage} 
                onChange={handleInputChange} 
                placeholder="Type a message" 
                className="flex-1 bg-transparent text-[#e9edef] placeholder-[#8696a0] focus:outline-none min-w-0" 
              />
            )}

            {newMessage.trim().length > 0 ? (
              <button type="submit" className="text-[#00a884] hover:text-[#008f6f] transition-colors shrink-0 p-1" aria-label="Send message">
                <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845 L1.101,21.757z"></path></svg>
              </button>
            ) : isRecording ? (
              <button type="button" onClick={stopRecording} className="text-red-500 hover:text-red-400 transition-colors shrink-0 p-1 bg-red-500/10 rounded-full" aria-label="Stop and send recording">
                <svg viewBox="0 0 24 24" height="24" width="24" fill="currentColor"><path d="M8 8h8v8H8z"/></svg>
              </button>
            ) : (
              <button type="button" onClick={startRecording} className="text-[#8696a0] hover:text-[#d1d7db] transition-colors shrink-0 p-1" aria-label="Record voice message">
                <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 24 24" xmlSpace="preserve"><path fill="currentColor" d="M11.999,14.942c2.001,0,3.531-1.53,3.531-3.531V4.35c0-2.001-1.53-3.531-3.531-3.531 c-2.001,0-3.531,1.53-3.531,3.531v7.061C8.468,13.412,9.998,14.942,11.999,14.942z M18.237,11.412c0,3.531-2.942,6.002-6.237,6.002 s-6.237-2.471-6.237-6.002H3.761c0,4.001,3.178,7.297,7.061,7.885v3.884h2.354v-3.884c3.884-0.588,7.061-3.884,7.061-7.885 L18.237,11.412z"></path></svg>
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}