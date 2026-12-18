"use client";

import { useState } from "react";
import { DatePicker } from "../DatePicker";
import { DaySelect, MoneyField, Sheet, TextField } from "./Sheet";
import {
  addCard,
  addCardPayment,
  adjustCard,
  CARD_COLORS,
  parseMoney,
  updateCard,
  type Card,
  type CardColor,
  type CardKind,
} from "@/lib/cards";
import { formatTL, parseAmount, todayISO } from "@/lib/format";

/** Kart ekler (`card` null) veya kartın adını, rengini, limitini ve günlerini günceller. */
export function CardFormSheet({
  card,
  onClose,
  onSaved,
}: {
  card: Card | null;
  onClose: () => void;
  onSaved: (id: string | null) => void;
}) {
  const [kind, setKind] = useState<CardKind>(card?.kind ?? "banka");
  const [name, setName] = useState(card?.name ?? "");
  const [color, setColor] = useState<CardColor>(card?.color ?? "adacayi");
  const [opening, setOpening] = useState("");
  const [limit, setLimit] = useState(card?.limit ? String(card.limit / 100).replace(".", ",") : "");
  const [cutDay, setCutDay] = useState<number | null>(card?.cutDay ?? null);
  const [dueDay, setDueDay] = useState<number | null>(card?.dueDay ?? null);
  const [saving, setSaving] = useState(false);

  const credit = kind === "kredi";
  const openingKurus = parseMoney(opening);
  const limitKurus = parseAmount(limit);
  const canSubmit =
    name.trim().length > 0 && (card !== null || openingKurus !== null) && (!credit || limitKurus !== null);

  async function submit() {
    setSaving(true);
    const fields = {
      name: name.trim(),
      color,
      limit: credit ? limitKurus : null,
      cutDay: credit ? cutDay : null,
      dueDay: credit ? dueDay : null,
    };
    if (card) {
      if (await updateCard(card, fields)) {
        onSaved(card.id);
        onClose();
        return;
      }
    } else {
      const id = await addCard(kind, openingKurus ?? 0, fields);
      if (id) {
        onSaved(id);
        onClose();
        return;
      }
    }
    setSaving(false);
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

      <fieldset>
        <legend className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Renk</legend>
        <div className="flex gap-3">
          {CARD_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-label={c.label}
              aria-pressed={color === c.id}
              onClick={() => setColor(c.id)}
              className={`size-10 rounded-full ${c.dot} ${
                color === c.id
                  ? "ring-2 ring-marka-600 ring-offset-2 ring-offset-white dark:ring-offset-zinc-900"
                  : ""
              }`}
            />
          ))}
        </div>
      </fieldset>

      {!card && (
        <MoneyField
          label={credit ? "Şu anki borcun" : "Şu anki bakiyen"}
          value={opening}
          onChange={setOpening}
          hint={
            credit
              ? "Kartta şu an ne kadar borç görünüyorsa onu yaz. Borç yoksa 0 yaz."
              : "Bankanın uygulamasında gördüğün güncel tutarı yaz. Boşsa 0 yaz."
          }
        />
      )}

      {credit && (
        <>
          <MoneyField
            label="Kart limiti"
            value={limit}
            onChange={setLimit}
            hint="Kullanılabilir limiti göstermek için gerekir."
          />
          <div className="flex gap-3">
            <DaySelect label="Hesap kesim günü" value={cutDay} onChange={setCutDay} />
            <DaySelect label="Son ödeme günü" value={dueDay} onChange={setDueDay} />
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Kredi kartı borcuna ödeme: banka kartından ya da başka bir yerden. */
export function PaymentSheet({
  card,
  debt,
  bankCards,
  onClose,
  onSaved,
}: {
  card: Card;
  debt: number;
  bankCards: Card[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [amount, setAmount] = useState(debt > 0 ? String(debt / 100).replace(".", ",") : "");
  const [from, setFrom] = useState<string>("");
  const [date, setDate] = useState(todayISO);
  const [saving, setSaving] = useState(false);
  const kurus = parseAmount(amount);

  async function submit() {
    if (kurus === null) return;
    setSaving(true);
    const ok = await addCardPayment({ toCard: card.id, fromCard: from || null, amount: kurus, date });
    if (ok) {
      onSaved();
      onClose();
    } else setSaving(false);
  }

  return (
    <Sheet
      title={`${card.name} ödemesi`}
      submitLabel="Ödemeyi kaydet"
      canSubmit={kurus !== null}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
    >
      <MoneyField
        label="Ödenen tutar"
        value={amount}
        onChange={setAmount}
        autoFocus
        hint={debt > 0 ? `Güncel borç ${formatTL(debt)}. Kısmi ödeme de girebilirsin.` : undefined}
      />

      <label className="block">
        <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Hangi karttan ödedin?
        </span>
        <select
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800"
        >
          <option value="">Başka bir yerden (nakit, havale…)</option>
          {bankCards.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="mt-1.5 block text-xs text-zinc-500 dark:text-zinc-400">
          Banka kartı seçersen o kartın bakiyesi de düşer.
        </span>
      </label>

      <div>
        <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Tarih</p>
        <DatePicker value={date} onChange={setDate} />
      </div>
    </Sheet>
  );
}

/** Kartta gerçekte görünen tutarı girince hesaplanan tutar ona eşitlenir. */
export function AdjustSheet({
  card,
  computed,
  onClose,
  onSaved,
}: {
  card: Card;
  computed: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const credit = card.kind === "kredi";
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const kurus = parseMoney(value);

  async function submit() {
    if (kurus === null) return;
    setSaving(true);
    if (await adjustCard(card, computed, kurus)) {
      onSaved();
      onClose();
    } else setSaving(false);
  }

  return (
    <Sheet
      title={credit ? "Borcu düzelt" : "Bakiyeyi düzelt"}
      submitLabel="Düzelt"
      canSubmit={kurus !== null}
      saving={saving}
      onClose={onClose}
      onSubmit={submit}
    >
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Uygulamada şu an {credit ? "borç" : "bakiye"} <b>{formatTL(computed)}</b> görünüyor. Bankanın
        uygulamasında farklıysa gerçek tutarı yaz, geri kalanı biz ayarlarız.
      </p>
      <MoneyField
        label={credit ? "Gerçek borç" : "Gerçek bakiye"}
        value={value}
        onChange={setValue}
        autoFocus
      />
    </Sheet>
  );
}
