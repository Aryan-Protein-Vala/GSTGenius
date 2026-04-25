// TDS Management Types

export type TDSSection = '194A' | '194C' | '194H' | '194I' | '194J' | '194M' | '194O' | '194Q';

export interface TDSRate {
  section: TDSSection;
  description: string;
  rate: number;
  threshold: number;
}

export interface TDSDeduction {
  id: string;
  userId: string;
  
  // Deduction details
  deducteeType: 'individual' | 'company';
  deducteeName: string;
  deducteePAN: string;
  
  // Financial
  amount: number;
  tdsSection: TDSSection;
  tdsRate: number;
  tdsAmount: number;
  
  // Period
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  financialYear: string;
  deductionDate: Date;
  
  // Payment
  challanNumber?: string;
  challanDate?: Date;
  bsrCode?: string;
  
  // Status
  status: 'pending' | 'paid' | 'filed';
  
  // Reference
  invoiceId?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export interface TDSCertificate {
  id: string;
  userId: string;
  deductionId: string;
  
  // Certificate details
  certificateNumber: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  financialYear: string;
  
  // Deductee
  deducteeName: string;
  deducteePAN: string;
  
  // Amounts
  totalAmount: number;
  tdsDeducted: number;
  
  // Dates
  issueDate: Date;
  
  // PDF
  pdfUrl?: string;
  
  // Metadata
  createdAt: Date;
}

// TDS Rates for common sections
export const TDS_RATES: TDSRate[] = [
  {
    section: '194A',
    description: 'Interest other than on securities',
    rate: 10,
    threshold: 40000, // For individuals, 50,000 for senior citizens
  },
  {
    section: '194C',
    description: 'Payment to contractors',
    rate: 1, // 1% for individuals, 2% for companies
    threshold: 100000,
  },
  {
    section: '194H',
    description: 'Commission or brokerage',
    rate: 5,
    threshold: 15000,
  },
  {
    section: '194I',
    description: 'Rent',
    rate: 10, // 2% for plant & machinery
    threshold: 240000,
  },
  {
    section: '194J',
    description: 'Fees for professional or technical services',
    rate: 10, // 2% for technical services
    threshold: 30000,
  },
  {
    section: '194M',
    description: 'Payment to contractors/professionals by individuals',
    rate: 5,
    threshold: 5000000,
  },
  {
    section: '194O',
    description: 'E-commerce transactions',
    rate: 1,
    threshold: 500000,
  },
  {
    section: '194Q',
    description: 'Purchase of goods',
    rate: 0.1,
    threshold: 5000000,
  },
];

// Helper functions
export function calculateTDS(amount: number, section: TDSSection, deducteeType: 'individual' | 'company'): number {
  const rateInfo = TDS_RATES.find(r => r.section === section);
  if (!rateInfo) return 0;
  
  // Check threshold
  if (amount < rateInfo.threshold) return 0;
  
  // Adjust rate for specific cases
  let rate = rateInfo.rate;
  
  if (section === '194C' && deducteeType === 'company') {
    rate = 2;
  }
  
  if (section === '194J' && amount > 100000) {
    rate = 10; // Professional services
  }
  
  return (amount * rate) / 100;
}

export function getTDSSection(description: string): TDSSection | null {
  const desc = description.toLowerCase();
  
  if (desc.includes('interest')) return '194A';
  if (desc.includes('contractor') || desc.includes('contract')) return '194C';
  if (desc.includes('commission') || desc.includes('brokerage')) return '194H';
  if (desc.includes('rent')) return '194I';
  if (desc.includes('professional') || desc.includes('technical') || desc.includes('consultant')) return '194J';
  if (desc.includes('ecommerce') || desc.includes('e-commerce')) return '194O';
  
  return null;
}

export function getQuarter(date: Date): 'Q1' | 'Q2' | 'Q3' | 'Q4' {
  const month = date.getMonth() + 1; // 1-12
  
  if (month >= 4 && month <= 6) return 'Q1';
  if (month >= 7 && month <= 9) return 'Q2';
  if (month >= 10 && month <= 12) return 'Q3';
  return 'Q4'; // Jan-Mar
}

export function getFinancialYear(date: Date): string {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  
  if (month >= 4) {
    return `${year}-${year + 1}`;
  } else {
    return `${year - 1}-${year}`;
  }
}
