import type { Metadata } from "next";
import { DM_Sans, Literata } from "next/font/google";
import SyncAgent from "@/components/sync-agent";
import "./globals.css";

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Bookworm", template: "%s · Bookworm" },
  description: "A cozy reading room for public-domain books.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${literata.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="wall min-h-full flex flex-col">
        <SyncAgent />
        {children}
      </body>
    </html>
  );
}
