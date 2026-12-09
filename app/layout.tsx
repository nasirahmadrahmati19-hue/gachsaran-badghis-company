import "./globals.css";
import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/lib/store";
import Frame from "./frame";

export const metadata: Metadata = {
  title: { default: "شرکت گچساران بادغیس | حسابات", template: "%s | گچساران بادغیس" },
  description: "مدیریت گدام گچ، حسابات، مشتریان و فاکتور — آفلاین، ابری، با ورود جیمیل",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "گچساران بادغیس" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" }
};
export const viewport: Viewport = { themeColor: "#14110B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="bg-scene" /><div className="grain" />
        <AppProvider><Frame>{children}</Frame></AppProvider>
      </body>
    </html>
  );
}
