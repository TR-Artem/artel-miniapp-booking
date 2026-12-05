import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toaster";

const sans = Manrope({
  subsets: ["cyrillic", "latin"],
  variable: "--font-manrope",
  display: "swap",
});

const display = Cormorant_Garamond({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Астра · Запись онлайн",
  description:
    "Демо Telegram Mini App: запись в салон за 30 секунд, бонусы и напоминания.",
  applicationName: "Артель · Астра",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Астра",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f9f8f6",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const metrikaId = process.env.NEXT_PUBLIC_METRIKA_ID;

  return (
    <html lang="ru" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <ToastProvider>{children}</ToastProvider>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
        />
        {metrikaId && (
          <Script id="yandex-metrika" strategy="afterInteractive">
            {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');ym(${Number(metrikaId)},'init',{clickmap:true,trackLinks:true,accurateTrackBounce:true});ym(${Number(metrikaId)},'hit',location.href);`}
          </Script>
        )}
      </body>
    </html>
  );
}
