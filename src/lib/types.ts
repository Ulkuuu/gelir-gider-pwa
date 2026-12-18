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
  /** Hangi karttan yapıldı; boşsa nakit / kartsız */
  cardId?: string | null;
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
