"use client";

import { createResource, mutate } from "./store";
import { getSupabase } from "./supabase/client";
import type { GroupDetail, GroupSummary } from "./types";

/** Ortak harcama gruplarının Supabase ile konuşan katmanı. */

const list = createResource<GroupSummary[]>(async () => {
  const { data, error } = await getSupabase().rpc("my_groups");
  if (error) throw error;
  return data as GroupSummary[];
});

export const useGroups = list.useSnapshot;

type DetailResource = ReturnType<typeof createResource<GroupDetail | "yok">>;
const details = new Map<string, DetailResource>();

function detailResource(id: string): DetailResource {
  let resource = details.get(id);
  if (!resource) {
    resource = createResource<GroupDetail | "yok">(async () => {
      const { data, error } = await getSupabase().rpc("group_detail", { p_group: id });
      // 22P02: adresteki kimlik geçerli bir uuid değil
      if (error?.code === "22P02") return "yok";
      if (error) throw error;
      return (data as GroupDetail | null) ?? "yok";
    });
    details.set(id, resource);
  }
  return resource;
}

/** data: null = yükleniyor, "yok" = grup silinmiş ya da üyesi değilsin. */
export function useGroupDetail(id: string) {
  return detailResource(id).useSnapshot();
}

export async function createGroup(name: string): Promise<string | null> {
  const created: { id: string | null } = { id: null };
  const ok = await mutate(async () => {
    const result = await getSupabase().rpc("create_group", { p_name: name });
    created.id = result.data as string | null;
    return result;
  });
  if (ok) void list.refresh();
  return created.id;
}

export async function deleteGroup(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("expense_groups").delete().eq("id", id));
  if (ok) {
    details.delete(id);
    await list.refresh();
  }
  return ok;
}

export async function addSharedExpense(
  groupId: string,
  expense: {
    description: string;
    amount: number;
    paidBy: string;
    date: string;
    splits: { user_id: string; amount: number }[];
  },
): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("create_shared_expense", {
      p_group: groupId,
      p_description: expense.description,
      p_amount: expense.amount,
      p_paid_by: expense.paidBy,
      p_date: expense.date,
      p_splits: expense.splits,
    }),
  );
  if (ok) {
    void list.refresh();
    await detailResource(groupId).refresh();
  }
  return ok;
}

export async function deleteSharedExpense(groupId: string, expenseId: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("shared_expenses").delete().eq("id", expenseId));
  if (ok) {
    void list.refresh();
    await detailResource(groupId).refresh();
  }
  return ok;
}

export interface InvitePreview {
  id: string;
  name: string;
  member_count: number;
  is_member: boolean;
}

export async function previewInvite(code: string): Promise<InvitePreview | null> {
  const { data, error } = await getSupabase().rpc("preview_group", { p_code: code });
  if (error) throw error;
  return data as InvitePreview | null;
}

export async function joinGroup(code: string): Promise<string | null> {
  const joined: { id: string | null } = { id: null };
  const ok = await mutate(async () => {
    const result = await getSupabase().rpc("join_group", { p_code: code });
    joined.id = result.data as string | null;
    return result;
  });
  if (ok) void list.refresh();
  return joined.id;
}

/** Kullanıcı "kod" yerine davet bağlantısının tamamını yapıştırmış olabilir. */
export function extractInviteCode(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]kod=([A-Za-z0-9]+)/);
  return match ? match[1] : trimmed;
}

export function inviteLink(code: string): string {
  return `${location.origin}/davet?kod=${code}`;
}
