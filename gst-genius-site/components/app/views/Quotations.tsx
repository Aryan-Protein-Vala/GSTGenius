'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { db } from '@/lib/firebaseConfig';
import { collection, getDocs, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { FileText, Plus, Trash2, CheckCircle, XCircle, ArrowRight } from 'lucide-react';

interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  items: any[];
  total: number;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  createdAt: string;
  notes?: string;
}

interface QuotationsProps {
  user: any;
  setView: (view: string) => void;
  onCreateInvoice?: (quotation: Quotation) => void;
}

export default function Quotations({ user, setView, onCreateInvoice }: QuotationsProps) {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    amount: 0,
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: ''
  });

  useEffect(() => {
    loadQuotations();
  }, [user]);

  async function loadQuotations() {
    if (!user) return;
    
    try {
      const quotationsRef = collection(db, `users/${user.uid}/quotations`);
      const quotationsSnap = await getDocs(quotationsRef);
      const quots = quotationsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Quotation[];
      
      // Sort by creation date
      quots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setQuotations(quots);
    } catch (error) {
      console.error('Error loading quotations:', error);
    } finally {
      setLoading(false);
    }
  }

  async function createQuotation() {
    if (!formData.customerName || !formData.amount) {
      alert('Please fill in customer name and amount');
      return;
    }

    try {
      const quotationsRef = collection(db, `users/${user.uid}/quotations`);
      const quotationNumber = 'QUOT-' + Date.now();

      await addDoc(quotationsRef, {
        quotationNumber,
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerPhone: formData.customerPhone,
        items: [{
          description: 'Service/Product',
          quantity: 1,
          rate: formData.amount,
          amount: formData.amount
        }],
        total: formData.amount,
        validUntil: formData.validUntil,
        status: 'draft',
        notes: formData.notes,
        createdAt: new Date().toISOString()
      });

      setFormData({
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        amount: 0,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: ''
      });
      setShowCreateDialog(false);
      await loadQuotations();
    } catch (error) {
      console.error('Error creating quotation:', error);
      alert('Failed to create quotation');
    }
  }

  async function updateStatus(id: string, status: 'sent' | 'accepted' | 'rejected') {
    try {
      const quotRef = doc(db, `users/${user.uid}/quotations`, id);
      await updateDoc(quotRef, { status });
      await loadQuotations();
    } catch (error) {
      console.error('Error updating quotation:', error);
    }
  }

  async function deleteQuotation(id: string) {
    if (!confirm('Delete this quotation?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user.uid}/quotations`, id));
      await loadQuotations();
    } catch (error) {
      console.error('Error deleting quotation:', error);
    }
  }

  async function convertToInvoice(quotation: Quotation) {
    if (!confirm('Convert this quotation to an invoice?')) return;
    
    try {
      // Create invoice from quotation
      const invoicesRef = collection(db, `users/${user.uid}/invoices`);
      const invoiceNumber = 'INV-' + Date.now();
      
      await addDoc(invoicesRef, {
        invoiceNumber,
        customerName: quotation.customerName,
        customerEmail: quotation.customerEmail || '',
        customerPhone: quotation.customerPhone || '',
        items: quotation.items,
        total: quotation.total,
        subtotal: quotation.total,
        cgst: 0,
        sgst: 0,
        igst: 0,
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'saved',
        paymentStatus: 'unpaid',
        notes: quotation.notes || '',
        createdAt: new Date().toISOString(),
        convertedFromQuotation: quotation.id
      });
      
      // Update quotation status
      await updateStatus(quotation.id, 'accepted');
      
      alert('Invoice created successfully!');
      setView('dashboard');
    } catch (error) {
      console.error('Error converting to invoice:', error);
      alert('Failed to create invoice');
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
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
            <FileText className="w-8 h-8" />
            Quotations
          </h2>
          <p className="text-gray-600 mt-1">
            Create quotes for customers and convert to invoices when accepted
          </p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Quotation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Quotation</DialogTitle>
              <DialogDescription>
                Create a quick quotation for your customer
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium mb-2">Customer Name *</label>
                <Input
                  value={formData.customerName}
                  onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                  placeholder="e.g. John Doe"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Customer Email</label>
                <Input
                  type="email"
                  value={formData.customerEmail}
                  onChange={(e) => setFormData({...formData, customerEmail: e.target.value})}
                  placeholder="customer@example.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Customer Phone</label>
                <Input
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({...formData, customerPhone: e.target.value})}
                  placeholder="+91 98765 43210"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Amount (₹) *</label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})}
                  placeholder="10000"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Valid Until</label>
                <Input
                  type="date"
                  value={formData.validUntil}
                  onChange={(e) => setFormData({...formData, validUntil: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Notes</label>
                <Input
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  placeholder="Additional notes..."
                />
              </div>
              
              <Button onClick={createQuotation} className="w-full">
                Create Quotation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{quotations.filter(q => q.status === 'sent').length}</div>
          <div className="text-sm text-gray-600">Pending</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{quotations.filter(q => q.status === 'accepted').length}</div>
          <div className="text-sm text-gray-600">Accepted</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{quotations.filter(q => q.status === 'rejected').length}</div>
          <div className="text-sm text-gray-600">Rejected</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{quotations.filter(q => q.status === 'accepted').reduce((sum, q) => sum + q.total, 0).toFixed(0)}</div>
          <div className="text-sm text-gray-600">Won Value</div>
        </Card>
      </div>

      {/* Quotations List */}
      {quotations.length === 0 ? (
        <Card className="p-12 text-center">
          <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Quotations Yet</h3>
          <p className="text-gray-600 mb-6">
            Create professional quotes for your customers
          </p>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Quotation
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {quotations.map((quotation) => (
            <Card key={quotation.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{quotation.quotationNumber}</h3>
                    <Badge className={getStatusColor(quotation.status)}>
                      {quotation.status}
                    </Badge>
                  </div>
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><span className="font-medium">{quotation.customerName}</span></p>
                    <p>Amount: <span className="font-medium">₹{quotation.total.toFixed(2)}</span></p>
                    <p>Valid Until: <span className="font-medium">{new Date(quotation.validUntil).toLocaleDateString()}</span></p>
                    <p className="text-xs text-gray-500">Created: {new Date(quotation.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                
                <div className="flex flex-col gap-2">
                  {quotation.status === 'draft' && (
                    <Button size="sm" onClick={() => updateStatus(quotation.id, 'sent')}>
                      Send Quote
                    </Button>
                  )}
                  
                  {quotation.status === 'sent' && (
                    <>
                      <Button size="sm" variant="default" onClick={() => updateStatus(quotation.id, 'accepted')}>
                        <CheckCircle className="w-4 h-4 mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateStatus(quotation.id, 'rejected')}>
                        <XCircle className="w-4 h-4 mr-1" /> Reject
                      </Button>
                    </>
                  )}
                  
                  {quotation.status === 'accepted' && (
                    <Button size="sm" onClick={() => convertToInvoice(quotation)}>
                      <ArrowRight className="w-4 h-4 mr-1" /> To Invoice
                    </Button>
                  )}
                  
                  <Button size="sm" variant="destructive" onClick={() => deleteQuotation(quotation.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          How Quotations Work
        </h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Create quotation just like creating an invoice</li>
          <li>Send to customer for approval</li>
          <li>Track acceptance/rejection status</li>
          <li>Convert accepted quotations to invoices with one click</li>
          <li>Set validity period for each quotation</li>
        </ul>
      </Card>
    </div>
  );
}
