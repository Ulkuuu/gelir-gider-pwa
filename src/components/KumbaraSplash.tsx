"use client";

import { useEffect, useRef, useState } from "react";

/** Arka arkaya dökülen paralar; x, akış düz bir çizgi gibi durmasın diye küçük kaymadır. */
const WOBBLE = [0, -7, 6, -3, 8, -6, 3, -8, 5, 0, -5, 7, -2, 6, -7, 1];
const COINS = WOBBLE.map((x, i) => ({ x, delay: 0.25 + i * 0.13 }));

const SPARKLES = [
  { x: 24, y: 66, size: 1, delay: 3.05 },
  { x: 216, y: 50, size: 1.25, delay: 3.15 },
  { x: 224, y: 208, size: 0.8, delay: 3.25 },
  { x: 14, y: 196, size: 0.9, delay: 3.35 },
];

/**
 * Paraların akıp içini doldurduğu kumbara. Animasyon bileşen ekrana geldikten sonra başlar;
 * yüzde yazısı altın seviyesinin animasyonundan okunduğu için ikisi hep aynı gider.
 */
export function KumbaraResmi() {
  const [playing, setPlaying] = useState(false);
  const fill = useRef<SVGGElement>(null);
  const percent = useRef<SVGTextElement>(null);

  useEffect(() => {
    if (!playing) {
      const frame = requestAnimationFrame(() => setPlaying(true));
      return () => cancelAnimationFrame(frame);
    }
    let frame = 0;
    const tick = () => {
      const animation = fill.current?.getAnimations()[0];
      const progress = animation ? (animation.effect?.getComputedTiming().progress ?? 0) : 1;
      if (percent.current) percent.current.textContent = `%${Math.round(progress * 100)}`;
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return (
    <svg
      viewBox="0 -115 240 350"
      className={`kumbara w-full max-w-[11rem] overflow-visible ${playing ? "kumbara-oynat" : ""}`}
      aria-hidden
    >
      <defs>
        <clipPath id="kumbara-govde">
          <ellipse cx="118" cy="150" rx="84" ry="64" />
        </clipPath>
        <clipPath id="kumbara-delik-ustu">
          <rect x="-200" y="-400" width="640" height="492" />
        </clipPath>
        <linearGradient id="kumbara-altin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde047" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <ellipse cx="120" cy="226" rx="92" ry="7" fill="black" opacity="0.12" />

      <g className="kumbara-yuksel">
        {/* kuyruk, bacaklar, kulak */}
        <path
          d="M34 140c-22-2-26-28-8-28 14 0 14 20-2 18"
          fill="none"
          stroke="white"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="64" y="196" width="28" height="30" rx="12" fill="white" />
        <rect x="144" y="196" width="28" height="30" rx="12" fill="white" />
        <path d="M152 100c2-30 20-42 38-42 4 22-2 42-16 54z" fill="white" />

        {/* cam gövde ve içinde yükselen altın */}
        <ellipse cx="118" cy="150" rx="84" ry="64" fill="white" fillOpacity="0.22" />
        <g clipPath="url(#kumbara-govde)">
          <g ref={fill} className="kumbara-dolum">
            <path
              className="kumbara-dalga"
              d="M-80 86q20-14 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V240H-80z"
              fill="url(#kumbara-altin)"
            />
          </g>
        </g>
        <ellipse
          cx="118"
          cy="150"
          rx="84"
          ry="64"
          fill="none"
          stroke="white"
          strokeWidth="6"
        />
        <text
          ref={percent}
          x="112"
          y="172"
          textAnchor="middle"
          fontSize="48"
          fontWeight="800"
          fill="#4c1d95"
        >
          %0
        </text>

        {/* delik, göz, burun */}
        <rect x="93" y="88" width="50" height="9" rx="4.5" fill="#4c1d95" />
        <circle cx="170" cy="120" r="7" fill="#4c1d95" />
        <circle cx="172.5" cy="117.5" r="2.4" fill="white" />
        <rect x="190" y="136" width="36" height="42" rx="17" fill="#fbcfe8" stroke="white" strokeWidth="5" />
        <ellipse cx="202" cy="157" rx="3.6" ry="6" fill="#9d174d" />
        <ellipse cx="215" cy="157" rx="3.6" ry="6" fill="#9d174d" />
      </g>

      <g clipPath="url(#kumbara-delik-ustu)">
        {COINS.map((coin) => (
          <g key={coin.delay} transform={`translate(${118 + coin.x} -95)`}>
            {/* Yatay ve dikey hareket ayrı hızlarda: birlikte dökülme kavisini çizerler. */}
            <g className="kumbara-savrul" style={{ animationDelay: `${coin.delay}s` }}>
              <g className="kumbara-para" style={{ animationDelay: `${coin.delay}s` }}>
                <circle r="17" fill="#fbbf24" stroke="#d97706" strokeWidth="3.5" />
                <text y="7.5" textAnchor="middle" fontSize="21" fontWeight="700" fill="#92400e">
                  ₺
                </text>
              </g>
            </g>
          </g>
        ))}
      </g>

      {SPARKLES.map((s) => (
        <g key={s.delay} transform={`translate(${s.x} ${s.y}) scale(${s.size})`}>
          <path
            className="kumbara-parilti"
            style={{ animationDelay: `${s.delay}s` }}
            d="M0-15C3-4 4-3 15 0 4 3 3 4 0 15-3 4-4 3-15 0-4-3-3-4 0-15z"
            fill="#fef08a"
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * Tanışma sorularından önceki açılış ekranı: paralar kumbaraya akar, kumbara dolar.
 */
export default function KumbaraSplash({ onStart }: { onStart: () => void }) {
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <KumbaraResmi />

          <h1 className="kumbara-yazi mt-6 text-3xl font-bold tracking-tight">
            Kumbaran dolmaya hazır
          </h1>
          <p className="kumbara-yazi mt-3 max-w-xs text-base text-white/90 [animation-delay:0.35s]">
            Paran nereye gidiyor, ne kadarı sende kalıyor, birlikte bakalım. Başlamak için 4 kısa sorum var.
          </p>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="kumbara-yazi mt-6 h-14 w-full rounded-2xl bg-white text-base font-semibold text-violet-700 shadow-lg transition active:scale-[0.99] [animation-delay:0.6s]"
        >
          Başlayalım
        </button>
      </div>
    </div>
  );
}
