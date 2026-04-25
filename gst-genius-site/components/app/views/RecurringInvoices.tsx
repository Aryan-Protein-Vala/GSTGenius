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
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Clock, Plus, Trash2, Pause, Play, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface RecurringInvoice {
  id: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerGSTIN?: string;
  customerState?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate: any;
  endDate?: any;
  nextInvoiceDate: any;
  active: boolean;
  items: any[];
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  invoicePrefix: string;
  dueDays: number;
  currentOccurrence: number;
  maxOccurrences?: number;
  lastInvoiceDate?: any;
  generatedInvoiceIds: string[];
  autoSend?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

interface RecurringInvoicesProps {
  user: any;
  setView: (view: string) => void;
}

export default function RecurringInvoices({ user, setView }: RecurringInvoicesProps) {
  const [recurringInvoices, setRecurringInvoices] = useState<RecurringInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [invoices, setInvoices] = useState<any[]>([]);
  const { toast } = useToast();

  // Form state
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV');
  const [dueDays, setDueDays] = useState(30);
  const [maxOccurrences, setMaxOccurrences] = useState<number | undefined>(undefined);
  const [autoSend, setAutoSend] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    if (!user) return;
    
    try {
      // Load recurring invoices
      const recurringRef = collection(db, `users/${user.uid}/recurringInvoices`);
      const recurringSnap = await getDocs(recurringRef);
      const recurring = recurringSnap.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startDate: data.startDate?.toDate ? data.startDate.toDate() : data.startDate,
          endDate: data.endDate?.toDate ? data.endDate.toDate() : data.endDate,
          nextInvoiceDate: data.nextInvoiceDate?.toDate ? data.nextInvoiceDate.toDate() : data.nextInvoiceDate,
          lastInvoiceDate: data.lastInvoiceDate?.toDate ? data.lastInvoiceDate.toDate() : data.lastInvoiceDate,
        } as RecurringInvoice;
      });
      
      setRecurringInvoices(recurring);

      // Load regular invoices for selection
      const invoicesRef = collection(db, `users/${user.uid}/invoices`);
      const invoicesSnap = await getDocs(invoicesRef);
      const inv = invoicesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setInvoices(inv);
    } catch (error) {
      console.error('Error loading recurring invoices:', error);
      toast('Error', 'Failed to load recurring invoices', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function createRecurringInvoice() {
    if (!selectedInvoiceId) {
      toast('Error', 'Please select an invoice', 'error');
      return;
    }

    const sourceInvoice = invoices.find(inv => inv.id === selectedInvoiceId);
    if (!sourceInvoice) return;

    try {
      const recurringRef = collection(db, `users/${user.uid}/recurringInvoices`);
      
      const nextInvoiceDate = calculateNextRunDate(new Date(startDate), frequency);
      
      // Calculate tax amounts from source invoice
      const items = sourceInvoice.items || [];
      const subtotal = items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);
      
      // Check if inter-state or intra-state
      const isInterState = sourceInvoice.customerGSTIN && 
        sourceInvoice.billerGSTIN && 
        sourceInvoice.customerGSTIN.substring(0, 2) !== sourceInvoice.billerGSTIN?.substring(0, 2);
      
      let cgst = 0, sgst = 0, igst = 0;
      items.forEach((item: any) => {
        const taxableAmount = item.qty * item.rate;
        const taxRate = parseFloat(item.taxRate || 18) / 100;
        if (isInterState) {
          igst += taxableAmount * taxRate;
        } else {
          cgst += taxableAmount * (taxRate / 2);
          sgst += taxableAmount * (taxRate / 2);
        }
      });
      
      const total = subtotal + cgst + sgst + igst;
      
      await addDoc(recurringRef, {
        customerName: sourceInvoice.customerName || 'Unknown',
        customerEmail: sourceInvoice.customerEmail || null,
        customerPhone: sourceInvoice.customerPhone || null,
        customerAddress: sourceInvoice.customerAddress || null,
        customerGSTIN: sourceInvoice.customerGSTIN || null,
        customerState: sourceInvoice.customerState || null,
        frequency,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        nextInvoiceDate,
        active: true,
        items,
        subtotal,
        cgst,
        sgst,
        igst,
        total,
        invoicePrefix: invoicePrefix || 'INV',
        dueDays: dueDays || 30,
        currentOccurrence: 0,
        maxOccurrences: maxOccurrences || null,
        generatedInvoiceIds: [],
        autoSend: autoSend || false,
        createdAt: new Date(),
        updatedAt: new Date(),
        sourceInvoiceId: selectedInvoiceId
      });

      toast('Success!', `Recurring invoice created! Next invoice: ${nextInvoiceDate.toLocaleDateString()}`,'success');

      setShowCreateDialog(false);
      setSelectedInvoiceId('');
      setFrequency('monthly');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate('');
      setInvoicePrefix('INV');
      setDueDays(30);
      setMaxOccurrences(undefined);
      setAutoSend(false);
      
      await loadData();
    } catch (error) {
      console.error('Error creating recurring invoice:', error);
      toast('Error', 'Failed to create recurring invoice', 'error');
    }
  }

  function calculateNextRunDate(fromDate: Date, freq: string): Date {
    const next = new Date(fromDate);
    
    switch (freq) {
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

  async function toggleStatus(id: string, currentActive: boolean) {
    try {
      const newActive = !currentActive;
      const recurringRef = doc(db, `users/${user.uid}/recurringInvoices`, id);
      await updateDoc(recurringRef, { 
        active: newActive,
        updatedAt: new Date()
      });
      
      toast(newActive ? 'Resumed' : 'Paused', `Recurring invoice ${newActive ? 'resumed' : 'paused'} successfully`, 'success');
      
      await loadData();
    } catch (error) {
      console.error('Error toggling status:', error);
      toast('Error', 'Failed to update status', 'error');
    }
  }

  async function deleteRecurring(id: string) {
    if (!confirm('Are you sure you want to delete this recurring invoice?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user.uid}/recurringInvoices`, id));
      toast('Deleted', 'Recurring invoice deleted successfully');
      await loadData();
    } catch (error) {
      console.error('Error deleting recurring invoice:', error);
      toast('Error', 'Failed to delete recurring invoice', 'error');
    }
  }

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
            <RefreshCw className="w-8 h-8" />
            Recurring Invoices
          </h2>
          <p className="text-gray-600 mt-1">
            Automate your regular invoicing - set it and forget it
          </p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Recurring
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Recurring Invoice</DialogTitle>
              <DialogDescription>
                Select an existing invoice to set up automatic recurring generation
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium mb-2">Select Invoice Template</label>
                <Select value={selectedInvoiceId} onValueChange={setSelectedInvoiceId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an invoice..." />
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
                <label className="block text-sm font-medium mb-2">Frequency</label>
                <Select value={frequency} onValueChange={(v: any) => setFrequency(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">End Date (Optional)</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="Leave empty for no end date"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Invoice Prefix</label>
                  <Input
                    type="text"
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value)}
                    placeholder="INV"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Due Days</label>
                  <Input
                    type="number"
                    value={dueDays}
                    onChange={(e) => setDueDays(Number(e.target.value))}
                    min="0"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Max Occurrences (Optional)</label>
                <Input
                  type="number"
                  value={maxOccurrences || ''}
                  onChange={(e) => setMaxOccurrences(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="Leave empty for unlimited"
                  min="1"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="autoSend"
                  checked={autoSend}
                  onChange={(e) => setAutoSend(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="autoSend" className="text-sm font-medium">
                  Auto-send invoices via email
                </label>
              </div>
              
              <Button onClick={createRecurringInvoice} className="w-full">
                Create Recurring Invoice
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{recurringInvoices.filter(r => r.active).length}</div>
          <div className="text-sm text-gray-600">Active Recurring</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{recurringInvoices.reduce((sum, r) => sum + r.currentOccurrence, 0)}</div>
          <div className="text-sm text-gray-600">Total Generated</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{recurringInvoices.reduce((sum, r) => sum + r.total, 0).toFixed(2)}</div>
          <div className="text-sm text-gray-600">Monthly Value</div>
        </Card>
      </div>

      {/* Recurring Invoices List */}
      {recurringInvoices.length === 0 ? (
        <Card className="p-12 text-center">
          <Clock className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Recurring Invoices Yet</h3>
          <p className="text-gray-600 mb-6">
            Create your first recurring invoice to automate your billing
          </p>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Recurring Invoice
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {recurringInvoices.map((recurring) => (
            <Card key={recurring.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{recurring.customerName}</h3>
                    <Badge variant={recurring.active ? 'default' : 'secondary'}>
                      {recurring.active ? 'Active' : 'Paused'}
                    </Badge>
                    <Badge variant="outline">{recurring.frequency}</Badge>
                  </div>
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Amount: <span className="font-medium">₹{recurring.total.toFixed(2)}</span></p>
                    <p>Next Invoice: <span className="font-medium">{recurring.nextInvoiceDate ? new Date(recurring.nextInvoiceDate).toLocaleDateString() : 'N/A'}</span></p>
                    <p>Generated: <span className="font-medium">{recurring.currentOccurrence} invoices</span></p>
                    {recurring.lastInvoiceDate && (
                      <p>Last Generated: <span className="font-medium">{new Date(recurring.lastInvoiceDate).toLocaleDateString()}</span></p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleStatus(recurring.id, recurring.active)}
                  >
                    {recurring.active ? (
                      <><Pause className="w-4 h-4 mr-1" /> Pause</>
                    ) : (
                      <><Play className="w-4 h-4 mr-1" /> Resume</>
                    )}
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteRecurring(recurring.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
