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

/** Format as "<jobCardNumber> - <jobName>" (or "<jobCode> - <jobName>") when present */
export const itemDisplayOf = (it: Item) => {
  const code = it.jobCardNumber?.trim() || it.jobCode?.trim() || "";
  const name = itemName(it).trim();
  if (code && name) return `${code} - ${name}`;
  return code || name;
};

export const jobCardNumbersOf = (j: JobForm): string[] =>
  (j.items ?? [])
    .map((it) => it.jobCardNumber?.trim())
    .filter((c): c is string => Boolean(c));

export const jobCodesOf = (j: JobForm): string[] =>
  (j.items ?? [])
    .map((it) => it.jobCode)
    .filter((c): c is string => Boolean(c));

/** Short label for toasts / aria labels */
export const jobLabelOf = (j: JobForm) =>
  jobCardNumbersOf(j)[0] ||
  jobCodesOf(j)[0] ||
  j.customerNameSnapshot ||
  j.customerId?.name ||
  "Job";

export const customerCodeOf = (j: Pick<JobForm, "customerId" | "customerCodeSnapshot">) =>
  j.customerId?.code?.trim() || j.customerCodeSnapshot?.trim() || "";

export const customerNameOf = (j: Pick<JobForm, "customerId" | "customerNameSnapshot">) =>
  j.customerNameSnapshot?.trim() || j.customerId?.name?.trim() || "";

/** Format as "<customerCode> - <customerName>" when code exists, else name */
export const customerDisplayOf = (
  j: Pick<JobForm, "customerId" | "customerNameSnapshot" | "customerCodeSnapshot">,
) => {
  const code = customerCodeOf(j);
  const name = customerNameOf(j);
  if (code && name) return `${code} - ${name}`;
  return code || name;
};

export const grandTotalOf = (j: JobForm) =>
  typeof j.finalTotalAmount === "number"
    ? j.finalTotalAmount
    : sumFigures((j.items ?? []).map(savedItemFigures)).grand;