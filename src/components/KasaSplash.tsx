/**
 * Açılış ekranının kasası. Gerçek 3B: yuvarlak köşeli bir kutu, çok ince dilimlerin derinlik
 * boyunca üst üste dizilmesiyle kurulur; kapı menteşesinden döner (stiller globals.css içinde, "k-"
 * ile başlar). Sade döngü: çark biraz döner, kapı açılır, altın ışık yanar, kapı kapanır.
 */

/** Arka duvar: tam dolu dilimler. */
const ARKA = [-60, -57, -54, -51];
/** Gövde: ortası açık dilimler (içlerinin kenarı kasanın iç duvarını oluşturur). Sonuncu ön çerçevedir. */
const GOVDE = Array.from({ length: 37 }, (_, i) => -48 + i * 3);
/** Kapı kalınlığı. */
const KAPI_KALINLIK = [-2, -4, -6, -8];

export function KasaResmi() {
  return (
    <div className="kasa3d" aria-hidden>
      <div className="k-golge" />
      <div className="k-sahne">
        <div className="k-kutu">
          {ARKA.map((z) => (
            <div key={z} className="k-s k-b" style={{ transform: `translateZ(${z}px)` }} />
          ))}
          {GOVDE.map((z, i) => (
            <div
              key={z}
              className={`k-s k-r${i === GOVDE.length - 1 ? " k-on" : ""}`}
              style={{ transform: `translateZ(${z}px)` }}
            />
          ))}

          {/* kasanın içi: altın ışık ve paralar */}
          <div className="k-isik k-isik-arka" />
          <div className="k-isik k-isik-on" />
          <div className="k-para k-para-1">₺</div>
          <div className="k-para k-para-2">₺</div>
          <div className="k-para k-para-3">₺</div>

          {/* kapı: sağdaki menteşeden açılır */}
          <div className="k-kapi">
            {KAPI_KALINLIK.map((z) => (
              <div key={z} className="k-kd" style={{ transform: `translateZ(${z}px)` }} />
            ))}
            <div className="k-kapi-arka" />
            <div className="k-kapi-on">
              <div className="k-carki">
                <span className="k-kol" />
                <span className="k-kol k-kol-2" />
                <span className="k-kol k-kol-3" />
                <span className="k-disk" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Tanışma sorularından önceki açılış ekranı: kasa açılıp kapanır. */
export default function KasaSplash({ onStart }: { onStart: () => void }) {
  return (
    <div className="acilis-zemin fixed inset-0 z-20 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <KasaResmi />

          <h1 className="kasa-yazi mt-6 text-3xl font-bold tracking-tight">
            Paranı birlikte yönetelim
          </h1>
          <p className="kasa-yazi mt-3 max-w-xs text-base opacity-80 [animation-delay:0.35s]">
            Paran nereye gidiyor, ne kadarı sende kalıyor, birlikte bakalım. Başlamak için 4 kısa sorum var.
          </p>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="kasa-yazi mt-6 h-14 w-full rounded-full bg-white text-base font-semibold text-[#4a2c36] shadow-lg transition active:scale-[0.99] [animation-delay:0.6s]"
        >
          Başlayalım
        </button>
      </div>
    </div>
  );
}
