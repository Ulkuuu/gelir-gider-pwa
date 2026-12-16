"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChartPie, House, List, Plus, Users } from "lucide-react";
import { AcilisEkrani } from "./AcilisEkrani";
import { AddTransactionSheet } from "./AddTransactionSheet";
import { needsOnboarding } from "@/lib/onboarding";
import { refreshAll, useTransactionsError } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface Toast {
  message: string;
  action?: { label: string; run: () => void };
}

const ToastContext = createContext<(toast: Toast) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

/** Alt menünün ve "+" butonunun görünmediği ekranlar */
const BARE_PATHS = ["/giris", "/kurulum", "/davet", "/tanisalim"];

const TABS = [
  { href: "/", label: "Özet", icon: House, active: "text-violet-700 dark:text-violet-300", pill: "bg-violet-100 dark:bg-violet-500/20" },
  { href: "/islemler", label: "İşlemler", icon: List, active: "text-emerald-700 dark:text-emerald-300", pill: "bg-emerald-100 dark:bg-emerald-500/20" },
  { href: "/analiz", label: "Analiz", icon: ChartPie, active: "text-orange-700 dark:text-orange-300", pill: "bg-orange-100 dark:bg-orange-500/20" },
  { href: "/gruplar", label: "Gruplar", icon: Users, active: "text-pink-700 dark:text-pink-300", pill: "bg-pink-100 dark:bg-pink-500/20" },
];

function LoadErrorBanner() {
  const error = useTransactionsError();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="mb-4 rounded-3xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300"
    >
      <p>{error}</p>
      <button type="button" onClick={refreshAll} className="mt-2 h-11 font-semibold underline">
        Tekrar dene
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showToast = useCallback((next: Toast) => {
    clearTimeout(timer.current);
    setToast(next);
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const closeSheet = useCallback(() => setAdding(false), []);
  const bare = BARE_PATHS.includes(pathname);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let userId: string | null | undefined;
    const {
      data: { subscription },
    } = getSupabase().auth.onAuthStateChange((event, session) => {
      const next = session?.user.id ?? null;
      if (event === "SIGNED_OUT") {
        // Tam sayfa geçişi bilerek: bellekteki kullanıcı verileri de temizlensin.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (location.pathname !== "/giris") location.assign("/giris");
      } else if (userId && next && next !== userId) {
        // Başka sekmede farklı bir hesaba geçildi: önceki hesabın verisi ekranda kalmasın.
        location.reload();
      }
      userId = next;
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshAll();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", refreshAll);
    return () => {
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", refreshAll);
    };
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Tanışma soruları zorunludur: cevaplanana kadar uygulamanın her sekmesi oraya yönlendirir.
  useEffect(() => {
    if (!isSupabaseConfigured || BARE_PATHS.includes(pathname)) return;
    let cancelled = false;
    void needsOnboarding().then((needed) => {
      if (needed && !cancelled) router.replace("/tanisalim");
    });
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        registration.active?.postMessage({
          type: "onbellege-al",
          page: pathname,
          assets: performance.getEntriesByType("resource").map((entry) => entry.name),
        });
      })
      .catch(() => {
        // Çevrimdışı destek olmadan da uygulama çalışır.
      });
  }, [pathname]);

  return (
    <ToastContext.Provider value={showToast}>
      <AcilisEkrani />
      <div className="mx-auto min-h-dvh w-full max-w-md bg-zinc-50 sm:shadow-xl dark:bg-zinc-950">
        <main className="px-4 pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] pb-[calc(10rem+env(safe-area-inset-bottom))]">
          {!bare && <LoadErrorBanner />}
          {children}
        </main>
      </div>

      {/* Sabit öğeler ortalanmış mobil sütuna hizalanır. */}
      <div
        hidden={bare}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md"
      >
        {toast && (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 right-36 flex min-h-12 animate-fade-in items-center justify-between gap-3 rounded-2xl bg-zinc-900 px-4 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="h-11 shrink-0 font-semibold text-violet-400 dark:text-violet-600"
                onClick={() => {
                  toast.action?.run();
                  clearTimeout(timer.current);
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}

        {/* Grup ekranında "+" kişisel işlem ekleyeceği için karışmasın diye gizlenir. */}
        <button
          type="button"
          hidden={pathname.startsWith("/gruplar/")}
          onClick={() => setAdding(true)}
          aria-label="Yeni işlem ekle"
          className="pointer-events-auto absolute right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] flex [&[hidden]]:hidden h-14 items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 pl-4 pr-5 text-base font-semibold text-white shadow-lg shadow-fuchsia-600/30 transition active:scale-95"
        >
          <Plus className="size-6" />
          Ekle
        </button>

        <nav
          aria-label="Ana menü"
          className="pointer-events-auto grid grid-cols-4 border-t border-zinc-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/90"
        >
          {TABS.map(({ href, label, icon: Icon, active: activeText, pill }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? activeText : "text-zinc-400 dark:text-zinc-500"
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${active ? pill : ""}`}
                >
                  <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} />
                </span>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {adding && (
        <AddTransactionSheet
          onClose={closeSheet}
          onSaved={() => showToast({ message: "İşlem kaydedildi" })}
        />
      )}
    </ToastContext.Provider>
  );
}
