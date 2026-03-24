import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TeleVoice - Telegram Softphone",
  description: "MicroSIP-style softphone powered by Telegram",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
