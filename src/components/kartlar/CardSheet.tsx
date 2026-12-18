"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { MoneyField, Sheet, TextField } from "./Sheet";
import { addCard, parseMoney, removeCard, updateCard, type Card, type CardKind } from "@/lib/cards";

/** Kart ekler (`card` null) ya da kartın adını ve güncel tutarını değiştirir / kartı siler. */
export function CardSheet({
  card,
  onClose,
  onSaved,
}: {
  card: Card | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [kind, setKind] = useState<CardKind>(card?.kind ?? "banka");
  const [name, setName] = useState(card?.name ?? "");
  const [amount, setAmount] = useState(card ? String(card.amount / 100).replace(".", ",") : "");
  const [saving, setSaving] = useState(false);

  const credit = kind === "kredi";
  const kurus = parseMoney(amount);
  const canSubmit = name.trim().length > 0 && kurus !== null;

  async function submit() {
    if (kurus === null) return;
    setSaving(true);
    const ok = card
      ? await updateCard(card.id, name.trim(), kurus)
      : await addCard(kind, name.trim(), kurus);
    if (ok) {
      onSaved(card ? "Kart güncellendi" : "Kart eklendi");
      onClose();
    } else setSaving(false);
  }

  async function remove() {
    if (!card || saving) return;
    if (!window.confirm(`“${card.name}” kartı silinsin mi? Tutarı toplamlardan çıkar.`)) return;
    setSaving(true);
    if (await removeCard(card.id)) {
      onSaved("Kart silindi");
      onClose();
    } else setSaving(false);
  }

  return (
    <Sheet
      title={card ? "Kartı düzenle" : "Yeni kart"}
      submitLabel={card ? "Kaydet" : "Kartı ekle"}
      canSubmit={canSubmit}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
    >
      {!card && (
        <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
          {(["banka", "kredi"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                kind === k
                  ? "bg-white text-marka-700 shadow-sm dark:bg-zinc-700 dark:text-marka-300"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              {k === "banka" ? "Banka kartı" : "Kredi kartı"}
            </button>
          ))}
        </div>
      )}

      <TextField
        label="Kartın adı"
        value={name}
        onChange={setName}
        maxLength={40}
        placeholder={credit ? "Örn. Garanti Bonus" : "Örn. Ziraat maaş kartı"}
      />

      <MoneyField
        label={credit ? "Güncel borcun" : "Güncel bakiyen"}
        value={amount}
        onChange={setAmount}
        hint={
          credit
            ? "Kartta şu an ne kadar borç görünüyorsa onu yaz. Borç yoksa 0 yaz. Bu tutar güncel borcuna eklenir."
            : "Bankanın uygulamasında gördüğün güncel tutarı yaz. Bu tutar toplam bakiyene eklenir."
        }
      />

      {card && (
        <button
          type="button"
          onClick={remove}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-red-600 dark:text-red-400"
        >
          <Trash2 className="size-[18px]" />
          Kartı sil
        </button>
      )}
    </Sheet>
  );
}
