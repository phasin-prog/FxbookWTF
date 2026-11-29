import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sansThai = IBM_Plex_Sans_Thai({
  variable: "--font-sans-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-num",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "REA Fxbook — Trading Calendar, MT5 Read-Only Sync & Notion Journal",
  description:
    "วิเคราะห์พอร์ตเทรด MT5 อัตโนมัติด้วย Investor Password (Read-Only), ปฏิทิน P&L รายวัน และ Trading Journal สไตล์ Notion",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${sansThai.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0B0D] text-[#F4F4F5] font-sans selection:bg-[#E5B94C]/30 selection:text-[#FDE68A]">
        {children}
      </body>
    </html>
  );
}
