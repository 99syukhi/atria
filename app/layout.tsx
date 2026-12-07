import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/marcellus/400.css";
import "@fontsource-variable/figtree/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Atria", template: "%s · Atria" },
  description: "Your own space for work and school: planner, notes, links, focus timer and habits.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Sets the right colours for the time of day before anything is drawn.
const paint = `(function(){var h=new Date().getHours()+new Date().getMinutes()/60,a="auto";try{a=localStorage.getItem("atria-look")||"auto"}catch(e){}
var p=h<5.5||h>=19?"night":h<8.5?"dawn":h<16.5?"day":"dusk";document.documentElement.dataset.phase=a=="dark"?"night":a=="light"&&p=="night"?"day":p})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-phase="day" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: paint }} /></head>
      <body>{children}</body>
    </html>
  );
}
