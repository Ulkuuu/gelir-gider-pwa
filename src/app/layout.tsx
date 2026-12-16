import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gelir-Gider Takip",
  description: "Kişisel ve ortak gelir-gider takip uygulaması",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Gelir-Gider", statusBarStyle: "black-translucent" },
  // Next yalnızca yeni adı (mobile-web-app-capable) basar; iOS Safari için eskisi de gerekli.
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#2563eb",
};

// Sayfa boyanmadan önce çalışır; karanlık modda beyaz parlamayı önler.
const themeScript = `
try {
  var t = localStorage.getItem("gelir-gider:tema");
  if (t === "koyu" || (!t && matchMedia("(prefers-color-scheme: dark)").matches))
    document.documentElement.classList.add("dark");
} catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
