"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChartPie, House, List, PiggyBank, UserRound } from "lucide-react";
import { AcilisEkrani } from "./AcilisEkrani";
import { AddTransactionSheet } from "./AddTransactionSheet";
import { needsOnboarding } from "@/lib/onboarding";
import { refreshAll, useTransactionsError } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { TransactionType } from "@/lib/types";

interface Toast {
  message: string;
  action?: { label: string; run: () => void };
}

const ToastContext = createContext<(toast: Toast) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

const AddTransactionContext = createContext<(type: TransactionType) => void>(() => {});

/** Yeni işlem penceresini "gelir" veya "gider" seçili olarak açar. */
export function useAddTransaction() {
  return useContext(AddTransactionContext);
}

/** Alt menünün ve "+" butonunun görünmediği ekranlar */
const BARE_PATHS = ["/giris", "/kurulum", "/tanisalim"];

const TABS = [
  { href: "/", label: "Özet", icon: House },
  { href: "/islemler", label: "İşlemler", icon: List },
  { href: "/birikim", label: "Birikim", icon: PiggyBank },
  { href: "/analiz", label: "Analiz", icon: ChartPie },
  { href: "/profil", label: "Profil", icon: UserRound },
];

function TabLink({ tab, pathname }: { tab: (typeof TABS)[number]; pathname: string }) {
  const { href, label, icon: Icon } = tab;
  const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      className={`flex h-12 items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-all duration-300 active:scale-95 ${
        active
          ? "bg-marka-600 px-5 text-white"
          : "w-12 text-zinc-500 dark:text-zinc-400"
      }`}
    >
      <Icon className="size-[21px] shrink-0" strokeWidth={active ? 2.25 : 1.75} />
      {active && label}
    </Link>
  );
}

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
  const [adding, setAdding] = useState<TransactionType | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showToast = useCallback((next: Toast) => {
    clearTimeout(timer.current);
    setToast(next);
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const closeSheet = useCallback(() => setAdding(null), []);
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
      <AddTransactionContext.Provider value={setAdding}>
      <div className="mx-auto min-h-dvh w-full max-w-md bg-zinc-50 sm:shadow-xl dark:bg-zinc-950">
        <main className="px-4 pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          {!bare && <LoadErrorBanner />}
          <div className="sayfa">{children}</div>
        </main>
      </div>
      </AddTransactionContext.Provider>

      {/* Sabit öğeler ortalanmış mobil sütuna hizalanır. */}
      <div
        hidden={bare}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md"
      >
        {toast && (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-4 right-4 flex min-h-12 animate-fade-in items-center justify-between gap-3 rounded-full bg-zinc-900 px-5 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="h-11 shrink-0 font-semibold text-zinc-300 dark:text-zinc-700"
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

        <nav
          aria-label="Ana menü"
          className="pointer-events-auto mx-4 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between rounded-full bg-white/85 p-1.5 shadow-[0_8px_30px_rgba(20,20,40,0.14)] ring-1 ring-black/5 backdrop-blur-xl dark:bg-zinc-900/85 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)] dark:ring-white/10"
        >
          {TABS.map((tab) => (
            <TabLink key={tab.href} tab={tab} pathname={pathname} />
          ))}
        </nav>
      </div>

      {adding && (
        <AddTransactionSheet
          initialType={adding}
          onClose={closeSheet}
          onSaved={() => showToast({ message: "İşlem kaydedildi" })}
        />
      )}
    </ToastContext.Provider>
  );
}
