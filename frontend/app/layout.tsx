import { OfflineSupport } from "@/lib/offline";
import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource/dm-serif-text/400.css";
import "@fontsource/noto-sans-tamil/400.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "LifeGuard AI — Personal life administration",
  description:
    "Keep documents, renewals, payments and family responsibilities together.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/brand.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <OfflineSupport />
      </body>
    </html>
  );
}
