// Recurring Invoice Types

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface RecurringInvoice {
  id: string;
  userId: string;
  organizationId?: string;
  
  // Recurring settings
  frequency: RecurringFrequency;
  startDate: Date;
  endDate?: Date;
  nextInvoiceDate: Date;
  maxOccurrences?: number;
  currentOccurrence: number;
  
  // Invoice template
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerGSTIN?: string;
  
  items: RecurringInvoiceItem[];
  
  // Financial
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  
  // Settings
  invoicePrefix: string;
  dueDays: number; // Days after invoice date
  autoSend: boolean; // Auto-send email when generated
  active: boolean;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  lastInvoiceDate?: Date;
  generatedInvoiceIds: string[]; // Track all generated invoices
}

export interface RecurringInvoiceItem {
  description: string;
  hsnCode?: string;
  quantity: number;
  rate: number;
  gstRate: number;
  amount: number;
}

// Helper function to calculate next invoice date
export function calculateNextInvoiceDate(
  currentDate: Date,
  frequency: RecurringFrequency
): Date {
  const next = new Date(currentDate);
  
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  
  return next;
}

// Check if recurring invoice should generate today
export function shouldGenerateInvoice(recurring: RecurringInvoice): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const nextDate = new Date(recurring.nextInvoiceDate);
  nextDate.setHours(0, 0, 0, 0);
  
  // Check if today is the day to generate
  if (nextDate.getTime() > today.getTime()) {
    return false;
  }
  
  // Check if active
  if (!recurring.active) {
    return false;
  }
  
  // Check if end date passed
  if (recurring.endDate) {
    const endDate = new Date(recurring.endDate);
    endDate.setHours(0, 0, 0, 0);
    if (today > endDate) {
      return false;
    }
  }
  
  // Check if max occurrences reached
  if (recurring.maxOccurrences && recurring.currentOccurrence >= recurring.maxOccurrences) {
    return false;
  }
  
  return true;
}

// Get frequency label
export function getFrequencyLabel(frequency: RecurringFrequency): string {
  const labels = {
    daily: 'Every Day',
    weekly: 'Every Week',
    monthly: 'Every Month',
    quarterly: 'Every 3 Months',
    yearly: 'Every Year',
  };
  return labels[frequency];
}
