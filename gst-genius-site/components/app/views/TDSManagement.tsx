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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { db } from '@/lib/firebaseConfig';
import { collection, getDocs, addDoc, doc, deleteDoc } from 'firebase/firestore';
import { FileText, Plus, Trash2, Download, Calculator } from 'lucide-react';

interface TDSDeduction {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  section: string;
  rate: number;
  amount: number;
  tdsAmount: number;
  deductionDate: string;
  quarter: string;
  financialYear: string;
  status: 'deducted' | 'paid' | 'filed';
}

interface TDSManagementProps {
  user: any;
  setView: (view: string) => void;
}

const TDS_SECTIONS = [
  { code: '194C', name: 'Payment to Contractors', rate: 1 },
  { code: '194J', name: 'Professional/Technical Services', rate: 10 },
  { code: '194I', name: 'Rent', rate: 10 },
  { code: '194H', name: 'Commission/Brokerage', rate: 5 },
  { code: '194A', name: 'Interest other than securities', rate: 10 },
];

export default function TDSManagement({ user, setView }: TDSManagementProps) {
  const [deductions, setDeductions] = useState<TDSDeduction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [invoices, setInvoices] = useState<any[]>([]);
  
  // Form state
  const [formData, setFormData] = useState({
    invoiceId: '',
    section: '194C',
    rate: 1,
    amount: 0
  });

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    if (!user) return;
    
    try {
      // Load TDS deductions
      const tdsRef = collection(db, `users/${user.uid}/tdsDeductions`);
      const tdsSnap = await getDocs(tdsRef);
      const tds = tdsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as TDSDeduction[];
      
      setDeductions(tds.sort((a, b) => new Date(b.deductionDate).getTime() - new Date(a.deductionDate).getTime()));

      // Load invoices for selection
      const invoicesRef = collection(db, `users/${user.uid}/invoices`);
      const invoicesSnap = await getDocs(invoicesRef);
      const inv = invoicesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setInvoices(inv);
    } catch (error) {
      console.error('Error loading TDS data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function addTDSDeduction() {
    if (!formData.invoiceId || !formData.amount) {
      alert('Please select invoice and enter amount');
      return;
    }

    const invoice = invoices.find(inv => inv.id === formData.invoiceId);
    if (!invoice) return;

    try {
      const tdsAmount = (formData.amount * formData.rate) / 100;
      const deductionDate = new Date();
      const quarter = getQuarter(deductionDate);
      const financialYear = getFinancialYear(deductionDate);

      const tdsRef = collection(db, `users/${user.uid}/tdsDeductions`);
      await addDoc(tdsRef, {
        invoiceId: formData.invoiceId,
        invoiceNumber: invoice.invoiceNumber,
        customerName: invoice.customerName,
        section: formData.section,
        rate: formData.rate,
        amount: formData.amount,
        tdsAmount,
        deductionDate: deductionDate.toISOString(),
        quarter,
        financialYear,
        status: 'deducted',
        createdAt: new Date().toISOString()
      });

      setFormData({
        invoiceId: '',
        section: '194C',
        rate: 1,
        amount: 0
      });
      setShowAddDialog(false);
      await loadData();
    } catch (error) {
      console.error('Error adding TDS deduction:', error);
      alert('Failed to add TDS deduction');
    }
  }

  function getQuarter(date: Date): string {
    const month = date.getMonth();
    if (month >= 3 && month <= 5) return 'Q1';
    if (month >= 6 && month <= 8) return 'Q2';
    if (month >= 9 && month <= 11) return 'Q3';
    return 'Q4';
  }

  function getFinancialYear(date: Date): string {
    const year = date.getFullYear();
    const month = date.getMonth();
    if (month >= 3) return `${year}-${year + 1}`;
    return `${year - 1}-${year}`;
  }

  async function deleteTDS(id: string) {
    if (!confirm('Delete this TDS deduction?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user.uid}/tdsDeductions`, id));
      await loadData();
    } catch (error) {
      console.error('Error deleting TDS:', error);
    }
  }

  function downloadTDSReport() {
    const csv = generateTDSCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TDS-Report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  }

  function generateTDSCSV(): string {
    const headers = ['Date', 'Invoice', 'Customer', 'Section', 'Rate %', 'Amount', 'TDS Amount', 'Quarter', 'FY', 'Status'];
    const rows = deductions.map(d => [
      new Date(d.deductionDate).toLocaleDateString(),
      d.invoiceNumber,
      d.customerName,
      d.section,
      d.rate,
      d.amount,
      d.tdsAmount,
      d.quarter,
      d.financialYear,
      d.status
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  const totalTDS = deductions.reduce((sum, d) => sum + d.tdsAmount, 0);
  const currentQuarterTDS = deductions
    .filter(d => d.quarter === getQuarter(new Date()) && d.financialYear === getFinancialYear(new Date()))
    .reduce((sum, d) => sum + d.tdsAmount, 0);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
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
            <Calculator className="w-8 h-8" />
            TDS Management
          </h2>
          <p className="text-gray-600 mt-1">
            Track Tax Deducted at Source for all invoices
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadTDSReport}>
            <Download className="w-4 h-4 mr-2" />
            Download Report
          </Button>
          
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add TDS Deduction
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add TDS Deduction</DialogTitle>
                <DialogDescription>
                  Record TDS deducted from an invoice
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Select Invoice *</label>
                  <Select value={formData.invoiceId} onValueChange={(v) => {
                    const inv = invoices.find(i => i.id === v);
                    setFormData({...formData, invoiceId: v, amount: inv?.total || 0});
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose invoice..." />
                    </SelectTrigger>
                    <SelectContent>
                      {invoices.map((inv) => (
                        <SelectItem key={inv.id} value={inv.id}>
                          {inv.invoiceNumber} - {inv.customerName} (₹{inv.total})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">TDS Section *</label>
                  <Select value={formData.section} onValueChange={(v) => {
                    const section = TDS_SECTIONS.find(s => s.code === v);
                    setFormData({...formData, section: v, rate: section?.rate || 1});
                  }}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TDS_SECTIONS.map((section) => (
                        <SelectItem key={section.code} value={section.code}>
                          {section.code} - {section.name} ({section.rate}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Taxable Amount (₹) *</label>
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})}
                  />
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm font-medium text-blue-900">
                    TDS to be deducted: ₹{((formData.amount * formData.rate) / 100).toFixed(2)}
                  </p>
                  <p className="text-xs text-blue-700 mt-1">
                    Rate: {formData.rate}% on ₹{formData.amount}
                  </p>
                </div>
                
                <Button onClick={addTDSDeduction} className="w-full">
                  Add TDS Deduction
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{deductions.length}</div>
          <div className="text-sm text-gray-600">Total Deductions</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{totalTDS.toFixed(2)}</div>
          <div className="text-sm text-gray-600">Total TDS</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{currentQuarterTDS.toFixed(2)}</div>
          <div className="text-sm text-gray-600">Current Quarter</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{getQuarter(new Date())}</div>
          <div className="text-sm text-gray-600">FY {getFinancialYear(new Date())}</div>
        </Card>
      </div>

      {/* TDS Deductions List */}
      {deductions.length === 0 ? (
        <Card className="p-12 text-center">
          <Calculator className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No TDS Deductions Yet</h3>
          <p className="text-gray-600 mb-6">
            Start tracking TDS deductions for your invoices
          </p>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Your First TDS Deduction
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {deductions.map((deduction) => (
            <Card key={deduction.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{deduction.invoiceNumber}</h3>
                    <Badge variant="outline">{deduction.section}</Badge>
                    <Badge>{deduction.status}</Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Customer</p>
                      <p className="font-medium">{deduction.customerName}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Amount</p>
                      <p className="font-medium">₹{deduction.amount}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">TDS ({deduction.rate}%)</p>
                      <p className="font-medium text-red-600">₹{deduction.tdsAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Period</p>
                      <p className="font-medium">{deduction.quarter} {deduction.financialYear}</p>
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-500 mt-2">
                    Deducted on: {new Date(deduction.deductionDate).toLocaleDateString()}
                  </p>
                </div>
                
                <Button size="sm" variant="destructive" onClick={() => deleteTDS(deduction.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          TDS Sections Reference
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          {TDS_SECTIONS.map(section => (
            <div key={section.code} className="text-gray-700">
              <span className="font-medium">{section.code}:</span> {section.name} ({section.rate}%)
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
