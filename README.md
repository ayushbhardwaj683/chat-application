# 💬 Real-Time WhatsApp Web Clone

A full-stack, real-time messaging application built to replicate the core functionalities and UI/UX of WhatsApp Web (Dark Mode). This project was built using Next.js, Convex, and Clerk, featuring seamless real-time syncing, group chats, typing indicators, and message reactions.

## 🚀 Live Demo & Video
- **Live Deployment:** [Insert Vercel Link Here]
- **Video Walkthrough:** [Insert Loom Link Here]

---

## ✨ Key Features

### Core Messaging
* **Real-Time Database:** Powered by Convex, messages appear instantly across clients without needing a browser refresh.
* **Typing Indicators:** Real-time "*typing...*" status appears when the other user is typing and auto-clears after 2 seconds of inactivity.
* **Unread Badges & Read Receipts:** Tracks message read states and displays unread count badges in the sidebar.
* **Online Presence:** Tracks user activity and displays a green dot and "Online" status for active users.

### Advanced Chat Features
* **Group Chats:** Create groups with multiple members, custom names, and view member counts in the sidebar.
* **Message Reactions:** Hover over any message to react with emojis (👍, ❤, 😂, 😮, 😢). Reactions are tallied and displayed beneath the message.
* **Animated Single Emojis:** Sending a single emoji removes the chat bubble and applies a CSS animation (e.g., bouncing, pulsing) based on the emotion, similar to native iMessage/WhatsApp behavior.
* **Smart Emoji Picker:** Integrated floating emoji picker that maintains input focus for seamless typing.

### Data Management ("Soft Deletes")
* **Clear & Delete Chat:** Users can clear messages or delete entire conversations from their view.
* **Soft Delete Logic:** Clearing/deleting a chat only removes it for the user who initiated the action. The conversation remains fully intact for the other participant. If the other user sends a new message, the chat reappears seamlessly.

### UI / UX
* **Pixel-Perfect Dark Mode:** Authentically styled to match the WhatsApp Web dark theme using Tailwind CSS.
* **Mobile Responsive:** Completely fluid layout. On mobile, the sidebar acts as the main screen, and opening a chat slides into a full-screen view with a native back button.
* **Dynamic Input Field:** The input area features a pill-design where the microphone icon smoothly transitions into a "Send" paper-plane icon the moment a user starts typing.

---

## 🛠️ Tech Stack

* **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS
* **Backend / Database:** Convex (Serverless Real-Time Database)
* **Authentication:** Clerk (Next.js Integration)
* **Icons:** Custom SVGs mapped to exact WhatsApp Web layouts

---

## 💻 Getting Started (Local Development)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd chat-application

```

### 2. Install dependencies

```bash
npm install

```

### 3. Set up environment variables

Create a `.env.local` file in the root directory and add your Clerk and Convex keys:

```env
# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Convex
CONVEX_DEPLOYMENT=your_convex_deployment_name
NEXT_PUBLIC_CONVEX_URL=your_convex_url

```

### 4. Start the Convex backend

This will start the real-time database and sync your schema.

```bash
npx convex dev

```

### 5. Start the Next.js development server

Open a new terminal window and run:

```bash
npm run dev

```

Navigate to `http://localhost:3000` to view the application.

---

## 🗄️ Database Schema (Convex)

* **`users`**: Stores synchronized profile data from Clerk (`clerkId`, `name`, `image`, `lastSeen`).
* **`conversations`**: Manages both 1-on-1 and Group chats (`members`, `isGroup`, `groupName`, `deletedBy` for soft deletes).
* **`messages`**: Stores message payloads, read states, soft-delete arrays, and user reaction objects.
* **`typingIndicators`**: Highly ephemeral table that quickly patches true/false states to broadcast live typing events.

