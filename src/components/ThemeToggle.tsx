"use client";

import { useSyncExternalStore } from "react";
import { Moon } from "lucide-react";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Profil ekranındaki "Karanlık mod" satırı. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("gelir-gider:tema", next ? "koyu" : "acik");
    } catch {
      // Tercih saklanamasa da tema bu oturumda değişir.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={toggle}
      className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
    >
      <Moon className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
      <span className="min-w-0 flex-1 text-[15px] font-medium">Karanlık mod</span>
      <span
        aria-hidden
        className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-300 ${
          dark ? "bg-marka-600" : "bg-zinc-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-7 rounded-full bg-white shadow transition-transform duration-300 ${
            dark ? "translate-x-5" : ""
          }`}
        />
      </span>
    </button>
  );
}
