import type { Metadata } from "next";
import "./globals.css";
import "./nika-ui.css";

export const metadata: Metadata = {
  title: "نیکا | مدیریت مجتمع مسکونی",
  description: "سامانه مدیریت مجتمع مسکونی نیکا",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
