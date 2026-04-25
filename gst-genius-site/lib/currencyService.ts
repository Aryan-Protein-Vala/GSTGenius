// Multi-Currency Support Service

export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';

export interface ExchangeRate {
  base: Currency;
  target: Currency;
  rate: number;
  lastUpdated: Date;
}

export interface CurrencyConfig {
  code: Currency;
  symbol: string;
  name: string;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
];

// Get exchange rate from external API
export async function getExchangeRate(from: Currency, to: Currency): Promise<number> {
  if (from === to) return 1;

  try {
    // Using exchangerate-api.com (free tier)
    const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`);
    const data = await response.json();
    
    return data.rates[to] || 1;
  } catch (error) {
    console.error('Error fetching exchange rate:', error);
    
    // Fallback approximate rates (relative to INR)
    const fallbackRates: Record<string, number> = {
      'INR-USD': 0.012,
      'INR-EUR': 0.011,
      'INR-GBP': 0.0095,
      'INR-AED': 0.044,
      'INR-SGD': 0.016,
      'USD-INR': 83,
      'EUR-INR': 90,
      'GBP-INR': 105,
      'AED-INR': 23,
      'SGD-INR': 62,
    };
    
    return fallbackRates[`${from}-${to}`] || 1;
  }
}

// Convert amount between currencies
export async function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency
): Promise<number> {
  const rate = await getExchangeRate(from, to);
  return amount * rate;
}

// Format currency amount
export function formatCurrency(amount: number, currency: Currency): string {
  const config = SUPPORTED_CURRENCIES.find(c => c.code === currency);
  if (!config) return amount.toFixed(2);

  return `${config.symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  })}`;
}

// Get currency symbol
export function getCurrencySymbol(currency: Currency): string {
  const config = SUPPORTED_CURRENCIES.find(c => c.code === currency);
  return config?.symbol || currency;
}

export default {
  getExchangeRate,
  convertCurrency,
  formatCurrency,
  getCurrencySymbol,
  SUPPORTED_CURRENCIES,
};
