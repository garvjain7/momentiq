import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Momentiq — Make birthdays memorable",
  description: "Create a birthday experience worth sharing.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
