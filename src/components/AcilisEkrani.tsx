"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { KasaResmi } from "./KasaSplash";

/** Giriş ve kurulum ekranlarının önüne konmaz; /tanisalim'in kendi kasa ekranı var. */
const EXCLUDED_PATHS = ["/giris", "/kurulum", "/tanisalim"];

/** Kasanın bir kez açılıp kapanmasına yetecek süre (döngü 3,8 sn) */
const VISIBLE_MS = 3900;
const FADE_MS = 300;
/** Uygulama arka planda en az bu kadar kaldıysa geri dönmek yeniden açmak sayılır */
const REOPEN_AFTER_MS = 60_000;

type Phase = "acik" | "kapaniyor" | "kapali";

/** Uygulama her açıldığında kısa süre görünen kasa animasyonu. Dokununca kapanır. */
export function AcilisEkrani() {
  const pathname = usePathname();
  const excluded = EXCLUDED_PATHS.includes(pathname);
  const [phase, setPhase] = useState<Phase>(excluded ? "kapali" : "acik");

  if (excluded && phase !== "kapali") setPhase("kapali");

  useEffect(() => {
    if (phase === "kapali") return;
    const timer =
      phase === "acik"
        ? setTimeout(() => setPhase("kapaniyor"), VISIBLE_MS)
        : setTimeout(() => setPhase("kapali"), FADE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    let hiddenAt: number | null = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else {
        if (hiddenAt !== null && Date.now() - hiddenAt >= REOPEN_AFTER_MS) setPhase("acik");
        hiddenAt = null;
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  if (phase === "kapali" || excluded) return null;

  return (
    <button
      type="button"
      onClick={() => setPhase("kapaniyor")}
      aria-label="Açılış ekranını kapat"
      className={`fixed inset-0 z-[60] flex w-full flex-col items-center justify-center acilis-zemin px-6 text-center transition-opacity duration-300 ${
        phase === "kapaniyor" ? "pointer-events-none opacity-0" : ""
      }`}
    >
      <KasaResmi />
      <span className="kasa-yazi mt-6 text-3xl font-bold tracking-tight">Gelir-Gider Takip</span>
    </button>
  );
}
