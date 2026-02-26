import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import { Id } from "@/convex/_generated/dataModel";

type Props = {
  searchParams: Promise<{ chat?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const resolvedSearchParams = await searchParams;
  const chatId = resolvedSearchParams.chat as Id<"conversations"> | undefined;

  return (
    <div className="flex h-screen bg-[#111b21] overflow-hidden text-[#e9edef] relative">
      
      {/* 👇 RESPONSIVE SIDEBAR 👇 */}
      {/* - On desktop (md:): Always visible, fixed width */}
      {/* - On mobile: Hidden if a chat is open, otherwise full width */}
      <div className={`h-full w-full md:w-[30%] lg:w-96 border-r border-[#222d34] ${chatId ? 'hidden md:flex' : 'flex'}`}>
        <Sidebar />
      </div>
      
      {/* 👇 RESPONSIVE CHAT AREA 👇 */}
      {/* - On desktop (md:): Flex-1 to fill remaining space */}
      {/* - On mobile: Absolute positioning to cover the entire screen */}
      <div className={`h-full flex-1 bg-[#0b141a] relative ${chatId ? 'flex fixed inset-0 z-50 md:static md:z-auto' : 'hidden md:flex'}`}>
        {chatId ? (
          <ChatArea chatId={chatId} />
        ) : (
          // Empty State (Only visible on desktop when no chat is selected)
          <div className="flex-1 flex flex-col items-center justify-center border-l border-[#222d34] relative w-full">
            <div className="absolute inset-0 bg-[#0b141a] opacity-50 z-0" style={{ backgroundImage: "url('https://static.whatsapp.net/rsrc.php/v3/yl/r/r_Qx0Hn2qG8.png')" }}></div>
            <div className="text-center z-10">
              <h2 className="text-3xl font-light text-[#e9edef] mb-4">WhatsApp for Web</h2>
              <p className="text-[#8696a0]">Select a chat from the sidebar to start messaging.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}