/**
 * Grup borçlarını sadeleştirme. Bu dosya bilerek hiçbir şey içe aktarmaz:
 * saf hesaplamadır ve tek başına test edilebilir.
 */

export interface Transfer {
  from: string;
  to: string;
  /** Kuruş */
  amount: number;
}

interface Balance {
  id: string;
  /** Kuruş. Artı: alacaklı, eksi: borçlu. */
  net: number;
}

/** Her kişinin net durumu: ödedikleri eksi payına düşenler. Toplamları 0'dır. */
export function netBalances(
  memberIds: string[],
  expenses: { amount: number; paid_by: string; splits: { user_id: string; amount: number }[] }[],
): Map<string, number> {
  const net = new Map<string, number>(memberIds.map((id) => [id, 0]));
  for (const e of expenses) {
    net.set(e.paid_by, (net.get(e.paid_by) ?? 0) + e.amount);
    for (const s of e.splits) net.set(s.user_id, (net.get(s.user_id) ?? 0) - s.amount);
  }
  return net;
}

/** Toplamı sıfır olan bir kümeyi en fazla (kişi sayısı - 1) transferle kapatır. */
function settle(balances: Balance[]): Transfer[] {
  const debtors = balances
    .filter((b) => b.net < 0)
    .map((b) => ({ id: b.id, left: -b.net }))
    .sort((a, b) => b.left - a.left || a.id.localeCompare(b.id));
  const creditors = balances
    .filter((b) => b.net > 0)
    .map((b) => ({ id: b.id, left: b.net }))
    .sort((a, b) => b.left - a.left || a.id.localeCompare(b.id));

  const transfers: Transfer[] = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(debtors[d].left, creditors[c].left);
    transfers.push({ from: debtors[d].id, to: creditors[c].id, amount });
    debtors[d].left -= amount;
    creditors[c].left -= amount;
    if (debtors[d].left === 0) d++;
    if (creditors[c].left === 0) c++;
  }
  return transfers;
}

/** Bu sayıya kadar kesin çözüm aranır (2^16 alt küme, anlık); üstünde açgözlü yöntem. */
const EXACT_LIMIT = 16;

/**
 * Herkesi ödeştiren en az sayıda transfer.
 *
 * n kişilik bir grup en fazla n-1 transferle kapanır. Grup, kendi içinde toplamı
 * sıfır olan k ayrı alt gruba bölünebiliyorsa n-k transfer yeter. Bu yüzden
 * "en az transfer", "en çok sayıda sıfır toplamlı alt grup" problemidir.
 */
export function simplifyDebts(net: Map<string, number>): Transfer[] {
  const open: Balance[] = [...net]
    .filter(([, value]) => value !== 0)
    .map(([id, value]) => ({ id, net: value }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const n = open.length;
  if (n === 0) return [];
  if (n > EXACT_LIMIT) return settle(open);

  const size = 1 << n;
  const sum = new Float64Array(size);
  // best[mask]: mask'teki kişiler sırayla eklenirken toplamın en çok kaç kez sıfırlanabileceği
  const best = new Int8Array(size);
  const removed = new Int8Array(size);
  for (let mask = 1; mask < size; mask++) {
    const low = 31 - Math.clz32(mask & -mask);
    sum[mask] = sum[mask & (mask - 1)] + open[low].net;
    let top = -1;
    for (let rest = mask; rest; rest &= rest - 1) {
      const i = 31 - Math.clz32(rest & -rest);
      const value = best[mask ^ (1 << i)];
      if (value > top) {
        top = value;
        removed[mask] = i;
      }
    }
    best[mask] = top + (sum[mask] === 0 ? 1 : 0);
  }

  const transfers: Transfer[] = [];
  let group: Balance[] = [];
  for (let mask = size - 1; mask; ) {
    if (sum[mask] === 0 && group.length > 0) {
      transfers.push(...settle(group));
      group = [];
    }
    const i = removed[mask];
    group.push(open[i]);
    mask ^= 1 << i;
  }
  transfers.push(...settle(group));
  return transfers.sort((a, b) => b.amount - a.amount);
}

/** Tutarı kişilere eşit böler; artan kuruşlar ilk kişilere birer birer dağıtılır. */
export function splitEqually(amount: number, userIds: string[]) {
  const share = Math.floor(amount / userIds.length);
  const extra = amount - share * userIds.length;
  return userIds.map((user_id, i) => ({ user_id, amount: share + (i < extra ? 1 : 0) }));
}
