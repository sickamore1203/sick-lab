import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sick Lab — Experimental design instruments",
    template: "%s — Sick Lab",
  },
  description:
    "Sick Lab: a laboratory of design instruments for light, line, form, layout and brand kits. Lightrails, Linerails, ASCII, Logo Grid Motion, Inflate, Ad Banner Creator and Stealth Support Toolkit.",
  applicationName: "Sick Lab",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full`}>
      <body className="h-full">{children}</body>
    </html>
  );
}
