// Quotation/Estimate Types

export type QuotationStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired';

export interface Quotation {
  id: string;
  userId: string;
  organizationId?: string;
  
  // Quotation details
  quotationNumber: string;
  quotationDate: Date;
  validUntil: Date;
  
  // Customer info
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerGSTIN?: string;
  
  // Items
  items: QuotationItem[];
  
  // Financial
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  discount?: number;
  discountType?: 'percentage' | 'fixed';
  total: number;
  
  // Terms
  termsAndConditions?: string;
  notes?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  
  // Status
  status: QuotationStatus;
  sentAt?: Date;
  viewedAt?: Date;
  respondedAt?: Date;
  
  // Conversion
  convertedToInvoice: boolean;
  invoiceId?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export interface QuotationItem {
  description: string;
  hsnCode?: string;
  quantity: number;
  unit?: string;
  rate: number;
  gstRate: number;
  discount?: number;
  amount: number;
}

// Default terms and conditions
export const DEFAULT_QUOTATION_TERMS = `
1. This quotation is valid for 30 days from the date of issue.
2. Prices are subject to change without prior notice.
3. GST will be charged as applicable.
4. Payment terms: 50% advance, 50% on delivery.
5. Delivery time: 15-20 working days from order confirmation.
6. Warranty as per manufacturer's terms.
`.trim();

// Helper functions
export function isQuotationExpired(quotation: Quotation): boolean {
  const today = new Date();
  const validUntil = new Date(quotation.validUntil);
  return today > validUntil;
}

export function getQuotationStatusColor(status: QuotationStatus): string {
  switch (status) {
    case 'draft': return 'gray';
    case 'sent': return 'blue';
    case 'viewed': return 'purple';
    case 'accepted': return 'green';
    case 'rejected': return 'red';
    case 'expired': return 'orange';
    default: return 'gray';
  }
}

export function getQuotationStatusLabel(status: QuotationStatus): string {
  switch (status) {
    case 'draft': return 'Draft';
    case 'sent': return 'Sent';
    case 'viewed': return 'Viewed';
    case 'accepted': return 'Accepted';
    case 'rejected': return 'Rejected';
    case 'expired': return 'Expired';
    default: return status;
  }
}

export function canConvertToInvoice(quotation: Quotation): boolean {
  return quotation.status === 'accepted' && !quotation.convertedToInvoice;
}

export function calculateQuotationTotal(items: QuotationItem[]): {
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
} {
  let subtotal = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  for (const item of items) {
    const itemAmount = item.quantity * item.rate;
    const discountAmount = item.discount || 0;
    const netAmount = itemAmount - discountAmount;
    
    subtotal += netAmount;
    
    const gstAmount = (netAmount * item.gstRate) / 100;
    // Assuming intra-state (CGST + SGST)
    cgst += gstAmount / 2;
    sgst += gstAmount / 2;
  }

  const total = subtotal + cgst + sgst + igst;

  return {
    subtotal,
    cgst,
    sgst,
    igst,
    total,
  };
}
