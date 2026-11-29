import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, Noto_Sans_Telugu, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";
import { Settings } from "@/components/Settings";
import { RobotLayer } from "@/components/three/Scenes";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["SOFT", "opsz"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const telugu = Noto_Sans_Telugu({ subsets: ["telugu"], variable: "--font-noto-telugu" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-noto-devanagari" });

// Title is set per page: the landing page's metadata, and the app's Nav for each screen.
export const metadata: Metadata = {
  description: "A voice-first evening check-in for parents who live alone. It doesn't replace your call. It makes sure your call matters.",
};

export const viewport: Viewport = { themeColor: "#F6F1E7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable} ${telugu.variable} ${devanagari.variable}`}>
      <body>
        <PrefsProvider>
          {children}
          <Settings />
          <RobotLayer />
        </PrefsProvider>
      </body>
    </html>
  );
}
