
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "نیکا | مدیریت مجتمع مسکونی",
  description: "سامانه مدیریت مجتمع مسکونی نیکا",
  icons: {
    icon: "/nika-logo.webp",
    shortcut: "/nika-logo.webp",
    apple: "/nika-logo.webp",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
