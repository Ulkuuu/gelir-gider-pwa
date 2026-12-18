import { useId } from "react";

/**
 * Büyük alanlarda (bakiye kartı, kartlar, boş ekranlar, hedefler) kullanılan 3D görünümlü finans
 * ikonları. Hepsi elle çizilmiş SVG'dir: parlak, renk geçişli yüzeyler, yumuşak ışık yansımaları,
 * altın paralar. Küçük boyutlarda (menü, kategori) kullanılmaz; orada sade çizgi ikonlar durur.
 */

export type Ikon3DAd = "kese" | "banka-karti" | "kredi-karti" | "kumbara" | "banknot" | "para";

/** Her ikonun gradyan kimlikleri ayrı olsun diye useId ile ön ek alınır. */
function useUid() {
  return useId().replace(/[^a-zA-Z0-9]/g, "");
}

function Defs({ u }: { u: string }) {
  return (
    <defs>
      <radialGradient id={`${u}altin`} cx="0.35" cy="0.3" r="0.85">
        <stop offset="0" stopColor="#fff3b0" />
        <stop offset="0.45" stopColor="#fbbf24" />
        <stop offset="1" stopColor="#c2740a" />
      </radialGradient>
      <linearGradient id={`${u}kenar`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fde68a" />
        <stop offset="0.5" stopColor="#d97706" />
        <stop offset="1" stopColor="#92400e" />
      </linearGradient>
      <linearGradient id={`${u}sedef`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#f9a8d4" />
        <stop offset="0.45" stopColor="#c084fc" />
        <stop offset="1" stopColor="#60a5fa" />
      </linearGradient>
      <linearGradient id={`${u}sedef-koyu`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#d946ef" />
        <stop offset="0.5" stopColor="#7c3aed" />
        <stop offset="1" stopColor="#2563eb" />
      </linearGradient>
      <linearGradient id={`${u}huni`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f5e1ff" />
        <stop offset="0.55" stopColor="#c4b5fd" />
        <stop offset="1" stopColor="#818cf8" />
      </linearGradient>
      <radialGradient id={`${u}pembe`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#f472b6" stopOpacity="0.7" />
        <stop offset="1" stopColor="#f472b6" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${u}mavi`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#3b82f6" stopOpacity="0.65" />
        <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${u}sari`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fbbf24" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${u}banka`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7dd3fc" />
        <stop offset="0.5" stopColor="#818cf8" />
        <stop offset="1" stopColor="#c084fc" />
      </linearGradient>
      <linearGradient id={`${u}kredi`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdba74" />
        <stop offset="0.5" stopColor="#f472b6" />
        <stop offset="1" stopColor="#a78bfa" />
      </linearGradient>
      <linearGradient id={`${u}parla`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${u}cip`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fef3c7" />
        <stop offset="1" stopColor="#f59e0b" />
      </linearGradient>
    </defs>
  );
}

/** Eğik duran, kalınlığı olan altın para (₺). */
function Coin({
  u,
  cx,
  cy,
  r,
  rot = 0,
}: {
  u: string;
  cx: number;
  cy: number;
  r: number;
  rot?: number;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      <circle cy={r * 0.2} r={r} fill="#9a5206" />
      <circle r={r} fill={`url(#${u}kenar)`} />
      <circle r={r * 0.8} fill={`url(#${u}altin)`} />
      <circle r={r * 0.8} fill="none" stroke="#b86e0a" strokeOpacity="0.55" strokeWidth={r * 0.06} />
      <text
        y={r * 0.33}
        textAnchor="middle"
        fontSize={r * 1.05}
        fontWeight="800"
        fill="#b45f06"
        stroke="#fff3b0"
        strokeWidth={r * 0.04}
        paintOrder="stroke"
        fontFamily="Arial, sans-serif"
      >
        ₺
      </text>
      <path
        d={`M${-r * 0.55} ${-r * 0.38} A${r * 0.68} ${r * 0.68} 0 0 1 ${r * 0.12} ${-r * 0.7}`}
        fill="none"
        stroke="#fff"
        strokeOpacity="0.6"
        strokeWidth={r * 0.13}
        strokeLinecap="round"
      />
    </g>
  );
}

function Shadow({ cx = 60, rx = 34 }: { cx?: number; rx?: number }) {
  return <ellipse cx={cx} cy="113" rx={rx} ry="5" fill="#1e1b4b" opacity="0.16" />;
}

function Sparkle({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0-10C2-3 3-2 10 0 3 2 2 3 0 10-2 3-3 2-10 0-3-2-2-3 0-10z"
      fill="#fff"
      opacity="0.9"
    />
  );
}

function Kese({ u }: { u: string }) {
  const body =
    "M46 42C38 56 22 64 22 85C22 104 40 112 60 112C80 112 98 104 98 85C98 64 82 56 74 42Z";
  return (
    <>
      <Shadow />
      <clipPath id={`${u}kese`}>
        <path d={body} />
      </clipPath>
      <path d={body} fill={`url(#${u}sedef)`} />
      <g clipPath={`url(#${u}kese)`}>
        <circle cx="82" cy="94" r="24" fill={`url(#${u}pembe)`} />
        <circle cx="40" cy="100" r="20" fill={`url(#${u}mavi)`} />
        <circle cx="66" cy="66" r="14" fill={`url(#${u}sari)`} />
        <path d="M22 96C34 108 50 112 60 112C82 112 98 104 98 90V112H22Z" fill="#312e81" opacity="0.18" />
      </g>
      <ellipse cx="42" cy="76" rx="7" ry="16" transform="rotate(-18 42 76)" fill="#fff" opacity="0.38" />
      <circle cx="35" cy="95" r="3" fill="#fff" opacity="0.5" />
      <path d="M45 40H75L73 49H47Z" fill="#1e1b2e" />
      <path d="M45 40H75L74.4 42.5H45.6Z" fill="#fff" opacity="0.25" />
      <path d="M30 16H90L75 40H45Z" fill={`url(#${u}huni)`} />
      <path d="M38 20L54 20L47 36L44 36Z" fill="#fff" opacity="0.4" />
      <ellipse cx="60" cy="16" rx="30" ry="7" fill="#c7b8f5" />
      <ellipse cx="60" cy="16.5" rx="25" ry="5" fill="#4c1d95" />
      <Coin u={u} cx={98} cy={40} r={13} rot={14} />
      <Coin u={u} cx={20} cy={54} r={11} rot={-16} />
      <Coin u={u} cx={66} cy={9} r={9} rot={22} />
    </>
  );
}

function Kart({ u, kredi }: { u: string; kredi: boolean }) {
  const fill = `url(#${u}${kredi ? "kredi" : "banka"})`;
  return (
    <>
      <Shadow cx={62} rx={40} />
      <g transform="rotate(-12 60 62)">
        <rect x="14" y="32" width="92" height="62" rx="10" fill={kredi ? "#9d3a8f" : "#4c4fc0"} />
        <clipPath id={`${u}yuz`}>
          <rect x="14" y="26" width="92" height="62" rx="10" />
        </clipPath>
        <rect x="14" y="26" width="92" height="62" rx="10" fill={fill} />
        <g clipPath={`url(#${u}yuz)`}>
          <circle cx="94" cy="80" r="26" fill={`url(#${u}pembe)`} />
          <circle cx="22" cy="30" r="24" fill="#fff" opacity="0.16" />
          <path d="M14 26H58L34 88H14Z" fill={`url(#${u}parla)`} opacity="0.7" />
        </g>
        <rect x="14" y="40" width="92" height="12" fill="#1e1b2e" opacity="0.82" />
        <rect x="24" y="60" width="19" height="15" rx="3.5" fill={`url(#${u}cip)`} />
        <path d="M24 67.5H43M33.5 60V75" stroke="#b45309" strokeOpacity="0.5" strokeWidth="1.2" />
        {kredi ? (
          <>
            <circle cx="84" cy="76" r="8" fill="#ef4444" opacity="0.85" />
            <circle cx="94" cy="76" r="8" fill="#fbbf24" opacity="0.85" />
          </>
        ) : (
          <rect x="66" y="72" width="30" height="5.5" rx="2.75" fill="#fff" opacity="0.7" />
        )}
        <rect x="14" y="26" width="92" height="62" rx="10" fill="none" stroke="#fff" strokeOpacity="0.45" />
      </g>
      <Coin u={u} cx={100} cy={92} r={12} rot={10} />
    </>
  );
}

function Kumbara({ u }: { u: string }) {
  return (
    <>
      <Shadow cx={58} rx={38} />
      <Coin u={u} cx={58} cy={30} r={13} rot={8} />
      <path d="M26 66C14 60 14 48 24 48C32 48 32 58 26 58" fill="none" stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" />
      <rect x="32" y="96" width="15" height="17" rx="7" fill="#8b5cf6" />
      <rect x="70" y="96" width="15" height="17" rx="7" fill="#7c3aed" />
      <path d="M72 50C73 36 82 30 92 30C94 42 91 52 82 58Z" fill="#c084fc" />
      <path d="M77 49C78 41 83 36 88 35C88 42 86 48 81 52Z" fill="#f9a8d4" />
      <clipPath id={`${u}gov`}>
        <ellipse cx="58" cy="76" rx="42" ry="33" />
      </clipPath>
      <ellipse cx="58" cy="76" rx="42" ry="33" fill={`url(#${u}sedef)`} />
      <g clipPath={`url(#${u}gov)`}>
        <circle cx="86" cy="92" r="24" fill={`url(#${u}pembe)`} />
        <circle cx="30" cy="94" r="22" fill={`url(#${u}mavi)`} />
        <circle cx="62" cy="52" r="14" fill={`url(#${u}sari)`} />
        <path d="M16 84C28 106 48 109 58 109C84 109 100 98 100 84V110H16Z" fill="#312e81" opacity="0.16" />
      </g>
      <rect x="45" y="44" width="27" height="6" rx="3" fill="#2e1065" />
      <ellipse cx="40" cy="66" rx="9" ry="14" transform="rotate(-22 40 66)" fill="#fff" opacity="0.36" />
      <rect x="92" y="66" width="19" height="25" rx="9.5" fill="#f9a8d4" />
      <rect x="92" y="66" width="19" height="25" rx="9.5" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
      <ellipse cx="99" cy="79" rx="2.6" ry="4.5" fill="#9d174d" />
      <ellipse cx="106" cy="79" rx="2.6" ry="4.5" fill="#9d174d" />
      <circle cx="82" cy="66" r="4" fill="#1e1b4b" />
      <circle cx="83.4" cy="64.6" r="1.4" fill="#fff" />
    </>
  );
}

function Banknot({ u }: { u: string }) {
  return (
    <>
      <Shadow cx={60} rx={40} />
      <g transform="rotate(10 60 62)">
        <rect x="16" y="34" width="86" height="48" rx="8" fill="#5b6bd6" />
        <rect x="16" y="30" width="86" height="48" rx="8" fill="#a5f3fc" />
        <rect x="16" y="30" width="86" height="48" rx="8" fill={`url(#${u}banka)`} opacity="0.85" />
      </g>
      <g transform="rotate(-10 60 62)">
        <rect x="14" y="44" width="88" height="50" rx="8" fill="#a1389a" />
        <clipPath id={`${u}not`}>
          <rect x="14" y="40" width="88" height="50" rx="8" />
        </clipPath>
        <rect x="14" y="40" width="88" height="50" rx="8" fill={`url(#${u}kredi)`} />
        <g clipPath={`url(#${u}not)`}>
          <circle cx="92" cy="84" r="26" fill={`url(#${u}pembe)`} />
          <path d="M14 40H56L34 90H14Z" fill={`url(#${u}parla)`} opacity="0.65" />
        </g>
        <rect x="21" y="47" width="74" height="36" rx="5" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx="58" cy="65" r="13" fill="#fff" opacity="0.35" />
        <text x="58" y="72" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
          ₺
        </text>
        <rect x="14" y="40" width="88" height="50" rx="8" fill="none" stroke="#fff" strokeOpacity="0.45" />
      </g>
      <Coin u={u} cx={98} cy={36} r={12} rot={12} />
      <Coin u={u} cx={24} cy={98} r={9} rot={-14} />
    </>
  );
}

function Para({ u }: { u: string }) {
  return (
    <>
      <Shadow cx={60} rx={36} />
      <Coin u={u} cx={86} cy={82} r={21} rot={14} />
      <Coin u={u} cx={50} cy={56} r={38} rot={-8} />
      <Sparkle x={100} y={26} s={1.1} />
      <Sparkle x={14} y={22} s={0.8} />
      <Sparkle x={106} y={58} s={0.6} />
    </>
  );
}

export function Ikon3D({ ad, className }: { ad: Ikon3DAd; className?: string }) {
  const u = useUid();
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <Defs u={u} />
      {ad === "kese" && <Kese u={u} />}
      {ad === "banka-karti" && <Kart u={u} kredi={false} />}
      {ad === "kredi-karti" && <Kart u={u} kredi />}
      {ad === "kumbara" && <Kumbara u={u} />}
      {ad === "banknot" && <Banknot u={u} />}
      {ad === "para" && <Para u={u} />}
    </svg>
  );
}
