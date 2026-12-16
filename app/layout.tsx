import Script from "next/script";
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/manrope";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import { LangProvider } from "@/components/providers/LangProvider";
import { LoadingScreen } from "@/components/shell/LoadingScreen";

export const metadata: Metadata = {
  title: { default: "Backtrack: find the gap behind the gap", template: "%s · Backtrack" },
  description:
    "Drop in your notes and Backtrack turns them into a 3D map of what you need to know first, then finds the real gap behind what you're stuck on.",
};

export const viewport: Viewport = { themeColor: "#e7d9bf" };

// Runs before paint: skip the intro if already seen this tab session, and apply saved reading prefs.
const prePaint = `try{var d=document.documentElement;if(sessionStorage.getItem('backtrack.seenIntro'))d.dataset.intro='seen';var p=JSON.parse(localStorage.getItem('backtrack.prefs')||'{}');if(p.font)d.dataset.font=p.font;if(p.motion)d.dataset.motion=p.motion;if(p.scale)d.style.setProperty('--text-scale',p.scale);}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="pre-paint" strategy="beforeInteractive">{prePaint}</Script>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <LangProvider>
          <LoadingScreen />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
