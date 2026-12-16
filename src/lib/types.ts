export type TransactionType = "gider" | "gelir";

export type CategoryId =
  | "market"
  | "yeme-icme"
  | "ulasim"
  | "faturalar"
  | "giyim"
  | "eglence"
  | "saglik"
  | "maas-burs"
  | "ek-gelir";

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Tutar kuruş cinsinden tam sayı: kayan nokta hatası olmasın diye. */
  amount: number;
  category: CategoryId;
  /** Yerel tarih, YYYY-MM-DD */
  date: string;
  description: string;
  createdAt: number;
  /** Tekrarlayan bir kuraldan onaylanarak oluştuysa */
  recurringRuleId?: string | null;
  recurringMonth?: string | null;
}

export interface BudgetLimit {
  category: CategoryId;
  /** Aylık harcama limiti, kuruş cinsinden */
  limit: number;
}

export interface RecurringRule {
  id: string;
  type: TransactionType;
  /** Kuruş cinsinden */
  amount: number;
  category: CategoryId;
  description: string;
  /** İlk işlemin tarihi, YYYY-MM-DD. Gün bilgisi buradan alınır. */
  startDate: string;
  /** Onaylanan veya atlanan aylar, YYYY-MM. İlk işlemin ayı baştan buradadır. */
  handled: string[];
}

export interface SavingsGoal {
  id: string;
  name: string;
  /** Kuruş cinsinden */
  target: number;
  deposits: { id: string; amount: number; date: string }[];
  /** Aylık hedeflerde ilerleme yalnızca içinde bulunulan ayın kayıtlarından hesaplanır */
  monthly: boolean;
}

export interface GroupSummary {
  id: string;
  name: string;
  member_count: number;
  /** Grubun toplam harcaması, kuruş */
  total: number;
}

export interface GroupMember {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface SharedExpense {
  id: string;
  description: string;
  /** Kuruş cinsinden */
  amount: number;
  paid_by: string;
  created_by: string;
  /** YYYY-MM-DD */
  date: string;
  splits: { user_id: string; amount: number }[];
}

export interface GroupDetail {
  id: string;
  name: string;
  created_by: string | null;
  invite_code: string;
  members: GroupMember[];
  expenses: SharedExpense[];
}
