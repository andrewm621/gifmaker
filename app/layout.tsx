import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GIF Maker — Create Animated GIFs in Your Browser",
  description:
    "Free browser-based GIF maker. Convert images, video, screen recordings, and webcam captures into animated GIFs. No upload required — everything runs locally.",
  openGraph: {
    title: "GIF Maker — Create Animated GIFs in Your Browser",
    description:
      "Free browser-based GIF maker. Convert images, video, screen recordings, and webcam captures into animated GIFs. No upload required — everything runs locally.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GIF Maker — Create Animated GIFs in Your Browser",
    description:
      "Free browser-based GIF maker. Convert images, video, screen recordings, and webcam captures into animated GIFs. No upload required — everything runs locally.",
  },
  other: {
    "theme-color": "#0a0a0b",
  },
};

// Inline script to set theme before first paint (avoids flash)
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'){document.documentElement.classList.remove('dark')}else if(t==='dark'){document.documentElement.classList.add('dark')}else{if(window.matchMedia('(prefers-color-scheme:dark)').matches){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
