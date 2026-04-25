'use client';

import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface FinancialReportsProps {
  setView: (view: string) => void;
  user: any;
  userRole?: string;
}

const FinancialReports = ({ setView, user, userRole }: FinancialReportsProps) => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  useEffect(() => {
    loadData();
  }, [user, selectedPeriod]);

  const loadData = async () => {
    if (!user) {
      console.log('⚠️ No user, cannot load financial data');
      return;
    }
    setLoading(true);
    try {
      let allInvoices: any[] = [];
      let allPurchases: any[] = [];

      if (userRole === 'ca') {
        console.log('📥 Loading financial data for CA:', user.uid);
        // 1. Fetch all connected clients
        const clientsQuery = query(collection(db, 'users'), where('connectedCA', '==', user.uid));
        const clientsSnap = await getDocs(clientsQuery);

        // 2. Fetch invoices/purchases for EACH client
        // Note: In a real app, this should be a backend aggregation or limited by pagination
        const promises = clientsSnap.docs.map(async (clientDoc) => {
          const invSnap = await getDocs(collection(db, 'users', clientDoc.id, 'invoices'));
          const purSnap = await getDocs(collection(db, 'users', clientDoc.id, 'purchases'));
          return {
            invoices: invSnap.docs.map(d => ({ id: d.id, ...d.data(), clientName: (clientDoc.data() as any).billerName })),
            purchases: purSnap.docs.map(d => ({ id: d.id, ...d.data(), clientName: (clientDoc.data() as any).billerName }))
          };
        });

        const results = await Promise.all(promises);
        results.forEach(res => {
          allInvoices = [...allInvoices, ...res.invoices];
          allPurchases = [...allPurchases, ...res.purchases];
        });

      } else {
        console.log('📥 Loading financial data for User:', user.uid);
        const invoicesSnap = await getDocs(collection(db, 'users', user.uid, 'invoices'));
        const purchasesSnap = await getDocs(collection(db, 'users', user.uid, 'purchases'));

        allInvoices = invoicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        allPurchases = purchasesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }

      console.log('✅ Loaded total invoices:', allInvoices.length, 'purchases:', allPurchases.length);

      // Filter by period
      const filteredInvoices = filterByPeriod(allInvoices);
      const filteredPurchases = filterByPeriod(allPurchases);

      setInvoices(filteredInvoices);
      setPurchases(filteredPurchases);
    } catch (error) {
      console.error('❌ Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterByPeriod = (data: any[]) => {
    if (selectedPeriod === 'all') {
      return data; // Return all data without filtering
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return data.filter(item => {
      const itemDate = new Date(item.invoiceDate || item.createdAt);
      if (selectedPeriod === 'thisMonth') {
        return itemDate >= startOfMonth;
      } else if (selectedPeriod === 'thisYear') {
        return itemDate >= startOfYear;
      }
      return true;
    });
  };

  const calculateRevenue = () => {
    const revenue = invoices.reduce((sum, inv) => {
      if (!inv.items || !Array.isArray(inv.items)) {
        console.warn('Invoice missing items:', inv);
        return sum;
      }
      const total = inv.items.reduce((acc: number, item: any) =>
        acc + ((item.qty || 0) * (item.rate || 0)), 0);
      return sum + total;
    }, 0);
    console.log('📊 Total Revenue:', revenue, 'from', invoices.length, 'invoices');
    return revenue;
  };

  const calculateExpenses = () => {
    return purchases.reduce((sum, pur) => sum + (pur.totalAmount || 0), 0);
  };

  const calculateProfit = () => {
    return calculateRevenue() - calculateExpenses();
  };

  const calculateGSTLiability = () => {
    const outputGST = invoices.reduce((sum, inv) => {
      return sum + inv.items.reduce((acc: number, item: any) => {
        const taxable = item.qty * item.rate;
        const taxRate = (item.taxRate || 0) / 100;
        return acc + (taxable * taxRate);
      }, 0);
    }, 0);

    const inputGST = purchases.reduce((sum, pur) => {
      return sum + (pur.cgst || 0) + (pur.sgst || 0) + (pur.igst || 0);
    }, 0);

    return outputGST - inputGST;
  };

  const getReceivables = () => {
    return invoices.filter(inv => inv.paymentStatus === 'unpaid' || inv.paymentStatus === 'partial');
  };

  const calculateReceivablesTotal = () => {
    return getReceivables().reduce((sum, inv) => {
      const total = inv.items.reduce((acc: number, item: any) =>
        acc + (item.qty * item.rate), 0);
      const paid = inv.paidAmount || 0;
      return sum + (total - paid);
    }, 0);
  };

  const exportGSTR1JSON = () => {
    const gstr1Data = {
      gstin: '',
      fp: selectedPeriod === 'thisMonth'
        ? new Date().toISOString().slice(0, 7).replace('-', '')
        : new Date().getFullYear().toString(),
      b2b: invoices.filter(inv => inv.customerGstin).map(inv => ({
        ctin: inv.customerGstin,
        inv: [{
          inum: inv.invoiceNumber,
          idt: inv.invoiceDate,
          val: inv.items.reduce((sum: number, item: any) => sum + (item.qty * item.rate), 0),
          itms: inv.items.map((item: any) => ({
            num: 1,
            itm_det: {
              hsn_sc: item.hsn || '',
              txval: item.qty * item.rate,
              rt: item.taxRate || 0,
              csamt: 0,
            }
          }))
        }]
      })),
      b2cs: invoices.filter(inv => !inv.customerGstin).map(inv => ({
        sply_ty: 'INTRA',
        txval: inv.items.reduce((sum: number, item: any) => sum + (item.qty * item.rate), 0),
        rt: 18,
        iamt: 0,
      })),
      hsn: {
        data: []
      }
    };

    const blob = new Blob([JSON.stringify(gstr1Data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GSTR1_${selectedPeriod}.json`;
    a.click();
  };

  const exportGSTR3BJSON = () => {
    const gstr3bData = {
      gstin: '',
      ret_period: selectedPeriod === 'thisMonth'
        ? new Date().toISOString().slice(0, 7).replace('-', '')
        : new Date().getFullYear().toString(),
      outward_supplies: {
        osup_det: {
          txval: calculateRevenue(),
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0
        }
      },
      inward_supplies: {
        isup_det: [{
          txval: calculateExpenses(),
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0
        }]
      },
      itc_elg: {
        itc_avl: [{
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0
        }]
      }
    };

    const blob = new Blob([JSON.stringify(gstr3bData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GSTR3B_${selectedPeriod}.json`;
    a.click();
  };

  if (loading) {
    return <div className="p-6">Loading reports...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => setView('dashboard')}>
              ← Back
            </Button>
            <h2 className="text-2xl font-bold text-gray-900">Financial Reports</h2>
          </div>
          <div className="flex gap-2">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="flex h-9 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="thisMonth">This Month</option>
              <option value="thisYear">This Year</option>
              <option value="all">All Time</option>
            </select>
            <Button onClick={exportGSTR1JSON} variant="outline">Export GSTR-1</Button>
            <Button onClick={exportGSTR3BJSON} variant="outline">Export GSTR-3B</Button>
          </div>
        </div>

        {/* P&L Summary */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Profit & Loss Statement</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-green-700">Total Revenue</p>
                  <p className="text-xs text-green-600">Sales & Income</p>
                </div>
                <p className="text-2xl font-bold text-green-900">₹{calculateRevenue().toFixed(2)}</p>
              </div>

              <div className="flex justify-between items-center p-4 bg-red-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-red-700">Total Expenses</p>
                  <p className="text-xs text-red-600">Purchases & Costs</p>
                </div>
                <p className="text-2xl font-bold text-red-900">₹{calculateExpenses().toFixed(2)}</p>
              </div>

              <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                <div>
                  <p className="text-sm font-medium text-blue-700">Net Profit</p>
                  <p className="text-xs text-blue-600">Revenue - Expenses</p>
                </div>
                <p className="text-3xl font-bold text-blue-900">₹{calculateProfit().toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* GST Liability */}
          <Card>
            <CardHeader>
              <CardTitle>GST Liability</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm font-medium text-purple-700 mb-2">Net GST Payable</p>
                  <p className="text-2xl font-bold text-purple-900">
                    ₹{calculateGSTLiability().toFixed(2)}
                  </p>
                  <p className="text-xs text-purple-600 mt-2">Output GST - Input Tax Credit</p>
                </div>
                <Button className="w-full" variant="outline" onClick={exportGSTR3BJSON}>
                  Download GSTR-3B JSON
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Receivables */}
          <Card>
            <CardHeader>
              <CardTitle>Accounts Receivable</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-amber-50 rounded-lg">
                  <p className="text-sm font-medium text-amber-700 mb-2">Outstanding Amount</p>
                  <p className="text-2xl font-bold text-amber-900">
                    ₹{calculateReceivablesTotal().toFixed(2)}
                  </p>
                  <p className="text-xs text-amber-600 mt-2">{getReceivables().length} unpaid invoices</p>
                </div>

                {getReceivables().length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {getReceivables().map(inv => {
                      const total = inv.items.reduce((acc: number, item: any) =>
                        acc + (item.qty * item.rate), 0);
                      const due = total - (inv.paidAmount || 0);
                      return (
                        <div key={inv.id} className="flex justify-between text-sm p-2 bg-white rounded border">
                          <span className="text-gray-700">{inv.customerName}</span>
                          <span className="font-semibold text-amber-700">₹{due.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FinancialReports;
