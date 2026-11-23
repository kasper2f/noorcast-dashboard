export type VatTreatment =
  | 'standard'
  | 'zero_rated'
  | 'exempt'
  | 'out_of_scope'
  | 'unknown';

export type InvoicePriceBasis = 'exclusive' | 'inclusive';
export type OutgoingDocumentStatus = 'draft' | 'issued' | 'voided' | 'legacy';
export type IncomingDocumentStatus = 'received' | 'verified' | 'rejected' | 'legacy';

export interface InvoiceLineItem {
  serviceName: string;
  description?: string;
  quantity: number | string;
  unitPrice: number | string;
  discountPercent?: number | string;
  vatTreatment: VatTreatment;
}

export interface InvoiceVatTotals {
  subtotalExcludingVat: number;
  vatAmount: number;
  totalIncludingVat: number;
  lines: Array<InvoiceLineItem & {
    subtotalExcludingVat: number;
    vatAmount: number;
    totalIncludingVat: number;
  }>;
}
