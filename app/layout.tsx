import type { Metadata } from "next";
import "@fontsource-variable/familjen-grotesk";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Stroll Gaming Association",
    template: "%s – Stroll",
  },
  description: "Book rooms, sign up for events and manage your membership at Stroll Gaming Association.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans text-[16px] leading-relaxed">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
