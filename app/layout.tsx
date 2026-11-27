import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Capsuleer | EVE Operations",
  description: "Ratting income, planetary production, and active blueprint jobs across your EVE characters.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
