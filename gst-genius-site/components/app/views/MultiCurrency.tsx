'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DollarSign, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

interface MultiCurrencyProps {
  user: any;
  setView: (view: string) => void;
}

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
];

export default function MultiCurrency({ user, setView }: MultiCurrencyProps) {
  const [baseCurrency, setBaseCurrency] = useState('INR');
  const [rates, setRates] = useState<Record<string, number>>({
    USD: 83.12,
    EUR: 90.45,
    GBP: 105.23,
    AED: 22.63,
    SGD: 61.78,
    INR: 1
  });
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [converting, setConverting] = useState(false);
  
  // Converter state
  const [fromCurrency, setFromCurrency] = useState('INR');
  const [toCurrency, setToCurrency] = useState('USD');
  const [amount, setAmount] = useState(10000);
  const [convertedAmount, setConvertedAmount] = useState(0);

  useEffect(() => {
    calculateConversion();
  }, [amount, fromCurrency, toCurrency]);

  function calculateConversion() {
    if (!amount) {
      setConvertedAmount(0);
      return;
    }

    // Convert from source to INR, then INR to target
    const fromRate = rates[fromCurrency];
    const toRate = rates[toCurrency];
    
    if (fromCurrency === 'INR') {
      setConvertedAmount(amount / toRate);
    } else if (toCurrency === 'INR') {
      setConvertedAmount(amount * fromRate);
    } else {
      const inrAmount = amount * fromRate;
      setConvertedAmount(inrAmount / toRate);
    }
  }

  async function refreshRates() {
    setConverting(true);
    
    // Simulate API call to get live rates
    setTimeout(() => {
      // In production, fetch from a real API like exchangerate-api.com
      const mockFluctuation = () => 0.98 + Math.random() * 0.04; // ±2%
      
      setRates({
        USD: 83.12 * mockFluctuation(),
        EUR: 90.45 * mockFluctuation(),
        GBP: 105.23 * mockFluctuation(),
        AED: 22.63 * mockFluctuation(),
        SGD: 61.78 * mockFluctuation(),
        INR: 1
      });
      
      setLastUpdated(new Date());
      setConverting(false);
    }, 1000);
  }

  function getChangeIndicator(currency: string): 'up' | 'down' | 'neutral' {
    // Mock change direction
    const random = Math.random();
    if (random > 0.6) return 'up';
    if (random < 0.4) return 'down';
    return 'neutral';
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button onClick={() => setView('dashboard')} variant="ghost" className="mb-2">
            ← Back to Dashboard
          </Button>
          <h2 className="text-3xl font-bold flex items-center gap-2">
            <DollarSign className="w-8 h-8" />
            Multi-Currency
          </h2>
          <p className="text-gray-600 mt-1">
            Live exchange rates and currency conversion
          </p>
        </div>
        
        <Button onClick={refreshRates} disabled={converting}>
          <RefreshCw className={`w-4 h-4 mr-2 ${converting ? 'animate-spin' : ''}`} />
          Refresh Rates
        </Button>
      </div>

      {/* Last Updated */}
      <div className="text-sm text-gray-600">
        Last updated: {lastUpdated.toLocaleTimeString()} on {lastUpdated.toLocaleDateString()}
      </div>

      {/* Currency Converter */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Currency Converter</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">From</label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="flex-1"
                placeholder="Amount"
              />
              <Select value={fromCurrency} onValueChange={setFromCurrency}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(curr => (
                    <SelectItem key={curr.code} value={curr.code}>
                      {curr.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">To</label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={convertedAmount.toFixed(2)}
                readOnly
                className="flex-1 bg-gray-50"
              />
              <Select value={toCurrency} onValueChange={setToCurrency}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(curr => (
                    <SelectItem key={curr.code} value={curr.code}>
                      {curr.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-lg font-semibold text-blue-900">
            {CURRENCIES.find(c => c.code === fromCurrency)?.symbol}{amount.toFixed(2)} = {CURRENCIES.find(c => c.code === toCurrency)?.symbol}{convertedAmount.toFixed(2)}
          </p>
          <p className="text-sm text-blue-700 mt-1">
            1 {fromCurrency} = {(fromCurrency === toCurrency ? 1 : fromCurrency === 'INR' ? 1 / rates[toCurrency] : toCurrency === 'INR' ? rates[fromCurrency] : (rates[fromCurrency] / rates[toCurrency])).toFixed(4)} {toCurrency}
          </p>
        </div>
      </Card>

      {/* Exchange Rates Grid */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Live Exchange Rates (Base: INR)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CURRENCIES.filter(c => c.code !== 'INR').map((currency) => {
            const change = getChangeIndicator(currency.code);
            return (
              <Card key={currency.code} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{currency.symbol}</span>
                      <span className="text-lg font-bold">{currency.code}</span>
                    </div>
                    <p className="text-sm text-gray-600">{currency.name}</p>
                  </div>
                  
                  {change !== 'neutral' && (
                    <div className={`flex items-center gap-1 ${change === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                      {change === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span className="text-xs">{(Math.random() * 2).toFixed(2)}%</span>
                    </div>
                  )}
                </div>
                
                <div className="mt-3">
                  <p className="text-sm text-gray-600">1 {currency.code} =</p>
                  <p className="text-2xl font-bold">₹{rates[currency.code].toFixed(2)}</p>
                </div>
                
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    ₹1 = {currency.symbol}{(1 / rates[currency.code]).toFixed(4)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Quick Conversions */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Quick Conversions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1000, 5000, 10000, 50000].map(amt => (
            <div key={amt} className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">₹{amt.toLocaleString()}</p>
              <p className="text-lg font-bold">${(amt / rates.USD).toFixed(2)}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          How to Use Multi-Currency
        </h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Create invoices in any supported currency</li>
          <li>Automatic conversion to INR for reports</li>
          <li>Live exchange rates updated regularly</li>
          <li>Support for 6 major currencies</li>
          <li>Convert amounts instantly with the calculator</li>
        </ul>
      </Card>
    </div>
  );
}
