import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traffic Camera Alert",
  description:
    "Real-time alerts when you approach red-light and speed cameras. Dark-themed live map, GPS tracking, and AI-powered camera discovery.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Camera Alert",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0b1220",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
