import type { Metadata } from 'next';
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs';
import './globals.css';

// Import our new components
import ConvexClientProvider from "@/components/ConvexClientProvider";
import SyncUserWithConvex from "@/components/SyncUserWithConvex";

export const metadata: Metadata = {
  title: 'Chat App',
  description: 'Realtime Chat App',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ConvexClientProvider>
          {/* Background sync component */}
          <SyncUserWithConvex />
          

          {/* MAIN CONTENT */}
          {children}
          
        </ConvexClientProvider>
      </body>
    </html>
  );
}