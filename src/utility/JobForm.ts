import { Item, JobForm } from "@/src/interfaces/job-form/getAll.type";

export const DEFAULT_VAT = 5;

export const round2 = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;

const toNum = (v: unknown): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};

export const formatAmount = (n?: number) =>
  (n ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export type ItemFigures = {
  amount: number;
  vatPercentage: number;
  vatAmount: number;
  total: number;
};

/** amount + VAT for one row (used live in the form) */
export const calcItem = (amount: unknown, vat: unknown): ItemFigures => {
  const a = toNum(amount);
  const p = toNum(vat);
  const vatAmount = round2((a * p) / 100);
  return { amount: a, vatPercentage: p, vatAmount, total: round2(a + vatAmount) };
};

/** Figures for a saved item: backend values win, frontend calc is the fallback */
export const savedItemFigures = (it: Item): ItemFigures => {
  const effectiveVat =
    it.isVatApplicable === false ? 0 : (it.vatPercentage ?? DEFAULT_VAT);
  const c = calcItem(it.amount, effectiveVat);
  return {
    ...c,
    vatAmount: typeof it.vatAmount === "number" ? it.vatAmount : c.vatAmount,
    total: typeof it.totalAmount === "number" ? it.totalAmount : c.total,
  };
};

export const sumFigures = (rows: ItemFigures[]) =>
  rows.reduce(
    (acc, r) => ({
      subtotal: round2(acc.subtotal + r.amount),
      vat: round2(acc.vat + r.vatAmount),
      grand: round2(acc.grand + r.total),
    }),
    { subtotal: 0, vat: 0, grand: 0 },
  );

export const itemName = (it: Item) =>
  it.jobNameSnapshot || it.jobNameId?.name || "";

export const jobCodesOf = (j: JobForm) =>
  (j.items ?? []).map((it) => it.jobCode).filter(Boolean);

/** Short label for toasts / aria labels */
export const jobLabelOf = (j: JobForm) =>
  jobCodesOf(j)[0] || j.customerNameSnapshot || j.customerId?.name || "Job";

export const grandTotalOf = (j: JobForm) =>
  typeof j.finalTotalAmount === "number"
    ? j.finalTotalAmount
    : sumFigures((j.items ?? []).map(savedItemFigures)).grand;