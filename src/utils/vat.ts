import type { InvoiceLineItem, InvoicePriceBasis, InvoiceVatTotals, VatTreatment } from '@/types/invoice';

export const SAUDI_STANDARD_VAT_RATE = 15;

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parseMoney(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.max(0, value) : 0;
  const parsed = Number(String(value ?? '').replace(/,/g, '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function vatRateForTreatment(treatment: VatTreatment): number {
  return treatment === 'standard' ? SAUDI_STANDARD_VAT_RATE : 0;
}

export function calculateInvoiceVat(
  items: InvoiceLineItem[],
  priceBasis: InvoicePriceBasis,
  invoiceDiscountPercent = 0,
): InvoiceVatTotals {
  const invoiceDiscount = Math.min(100, parseMoney(invoiceDiscountPercent)) / 100;
  const lines = items.map((item) => {
    const quantity = parseMoney(item.quantity);
    const unitPrice = parseMoney(item.unitPrice);
    const lineDiscount = Math.min(100, parseMoney(item.discountPercent)) / 100;
    const treatment = item.vatTreatment || 'unknown';
    const rate = vatRateForTreatment(treatment) / 100;
    const enteredAmount = roundCurrency(quantity * unitPrice * (1 - lineDiscount) * (1 - invoiceDiscount));

    if (priceBasis === 'inclusive') {
      const totalIncludingVat = enteredAmount;
      const subtotalExcludingVat = rate > 0
        ? roundCurrency(totalIncludingVat / (1 + rate))
        : totalIncludingVat;
      const vatAmount = treatment === 'unknown'
        ? 0
        : roundCurrency(totalIncludingVat - subtotalExcludingVat);
      return { ...item, subtotalExcludingVat, vatAmount, totalIncludingVat };
    }

    const subtotalExcludingVat = enteredAmount;
    const vatAmount = treatment === 'unknown' ? 0 : roundCurrency(subtotalExcludingVat * rate);
    return {
      ...item,
      subtotalExcludingVat,
      vatAmount,
      totalIncludingVat: roundCurrency(subtotalExcludingVat + vatAmount),
    };
  });

  return {
    subtotalExcludingVat: roundCurrency(lines.reduce((sum, item) => sum + item.subtotalExcludingVat, 0)),
    vatAmount: roundCurrency(lines.reduce((sum, item) => sum + item.vatAmount, 0)),
    totalIncludingVat: roundCurrency(lines.reduce((sum, item) => sum + item.totalIncludingVat, 0)),
    lines,
  };
}
