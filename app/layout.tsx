import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_JP } from "next/font/google";
import localFont from "next/font/local";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { PageTransition } from "@/components/site/page-transition";
import { SkyBackground } from "@/components/site/sky-background";
import { Preloader } from "@/components/site/preloader";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bedog = localFont({
  src: "../public/fonts/bedog.otf",
  variable: "--font-display",
  display: "swap",
});

const notoSansJP = Noto_Sans_JP({
  weight: "900",
  subsets: ["latin"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KŌTAI · From your city to the cosmos",
  description:
    "Ask anything about space. An AI agent team answers in plain words, checks every live number against NASA and launch data, and finds videos to watch next.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bedog.variable} ${notoSansJP.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScroll />
        <SkyBackground />
        <Preloader />
        <Header />
        <PageTransition>{children}</PageTransition>
        <Footer />
      </body>
    </html>
  );
}
