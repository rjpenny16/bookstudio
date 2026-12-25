import type { Metadata } from "next";
import { TopBar } from "@/components/TopBar";
import { InboxRunner } from "@/components/inbox/InboxRunner";
import { fontFaceCss } from "@/lib/render/fonts";
import { DYE_SCRIPT } from "@/lib/ui/dye";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookStudio",
  description: "Open-source, AI-automated publishing studio for Amazon KDP print books",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The color of the last book is put on <html> before the page is drawn, so the server's copy has no style to match.
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: fontFaceCss() }} />
        <script dangerouslySetInnerHTML={{ __html: DYE_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <TopBar />
        <InboxRunner />
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
