import type { Metadata } from "next";
import "./globals.css";
import { VideoProvider } from "@/context/VideoContext";

export const metadata: Metadata = {
  title: "CreatorDrop — Upload once. Caption everywhere.",
  description:
    "Upload your short-form video and get AI-generated captions for Instagram, YouTube, X, LinkedIn, and Threads — plus 3 styled thumbnail variations per platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <VideoProvider>{children}</VideoProvider>
      </body>
    </html>
  );
}
