"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "../convex/_generated/api";

export default function SyncUserWithConvex() {
  const { user } = useUser();
  const storeUser = useMutation(api.users.storeUser);
  const updatePresence = useMutation(api.users.updatePresence); // 👈 NEW

  useEffect(() => {
    if (!user) return;

    const syncUser = async () => {
      try {
        await storeUser({
          clerkId: user.id,
          name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Anonymous",
          image: user.imageUrl,
        });
      } catch (error) {
        console.error("Failed to sync user:", error);
      }
    };

    syncUser();

    // 👈 NEW: Ping presence every 30 seconds
    const intervalId = setInterval(() => {
      updatePresence().catch(console.error);
    }, 30000);

    return () => clearInterval(intervalId);
  }, [user, storeUser, updatePresence]);

  return null;
}