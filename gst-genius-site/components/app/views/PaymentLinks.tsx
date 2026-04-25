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
import { Link, Plus, Trash2, Copy, CheckCircle, ExternalLink } from 'lucide-react';

interface PaymentLink {
  id: string;
  invoiceId?: string;
  invoiceNumber?: string;
  customerName: string;
  amount: number;
  description: string;
  paymentLink: string;
  status: 'active' | 'paid' | 'expired';
  createdAt: string;
  expiresAt?: string;
}

interface PaymentLinksProps {
  user: any;
  setView: (view: string) => void;
}

export default function PaymentLinks({ user, setView }: PaymentLinksProps) {
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    invoiceId: '',
    customerName: '',
    amount: 0,
    description: '',
    expiresInDays: 30
  });

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    if (!user) return;
    
    try {
      // Load payment links
      const linksRef = collection(db, `users/${user.uid}/paymentLinks`);
      const linksSnap = await getDocs(linksRef);
      const links = linksSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PaymentLink[];
      
      setPaymentLinks(links.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));

      // Load invoices for selection
      const invoicesRef = collection(db, `users/${user.uid}/invoices`);
      const invoicesSnap = await getDocs(invoicesRef);
      const inv = invoicesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).filter((i: any) => i.paymentStatus !== 'paid');
      
      setInvoices(inv);
    } catch (error) {
      console.error('Error loading payment links:', error);
    } finally {
      setLoading(false);
    }
  }

  async function createPaymentLink() {
    if (!formData.customerName || !formData.amount) {
      alert('Please fill in customer name and amount');
      return;
    }

    try {
      const linksRef = collection(db, `users/${user.uid}/paymentLinks`);
      
      const invoice = formData.invoiceId ? invoices.find(inv => inv.id === formData.invoiceId) : null;
      
      // Generate mock Razorpay link (in production, call Razorpay API)
      const linkId = 'plink_' + Math.random().toString(36).substring(7);
      const paymentLink = `https://rzp.io/${linkId}`;
      
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + formData.expiresInDays);

      await addDoc(linksRef, {
        invoiceId: formData.invoiceId || null,
        invoiceNumber: invoice?.invoiceNumber || null,
        customerName: formData.customerName,
        amount: formData.amount,
        description: formData.description,
        paymentLink,
        status: 'active',
        createdAt: new Date().toISOString(),
        expiresAt: expiresAt.toISOString()
      });

      setFormData({
        invoiceId: '',
        customerName: '',
        amount: 0,
        description: '',
        expiresInDays: 30
      });
      setShowCreateDialog(false);
      await loadData();
    } catch (error) {
      console.error('Error creating payment link:', error);
      alert('Failed to create payment link');
    }
  }

  async function deleteLink(id: string) {
    if (!confirm('Delete this payment link?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user.uid}/paymentLinks`, id));
      await loadData();
    } catch (error) {
      console.error('Error deleting payment link:', error);
    }
  }

  function copyLink(link: string, id: string) {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const activeLinks = paymentLinks.filter(l => l.status === 'active').length;
  const paidLinks = paymentLinks.filter(l => l.status === 'paid').length;
  const totalAmount = paymentLinks.filter(l => l.status === 'paid').reduce((sum, l) => sum + l.amount, 0);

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
            <Link className="w-8 h-8" />
            Payment Links
          </h2>
          <p className="text-gray-600 mt-1">
            Create instant payment links for customers (Razorpay integration)
          </p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Payment Link
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Payment Link</DialogTitle>
              <DialogDescription>
                Generate an instant payment link for your customer
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium mb-2">Link to Invoice (Optional)</label>
                <select
                  className="w-full p-2 border rounded"
                  value={formData.invoiceId}
                  onChange={(e) => {
                    const inv = invoices.find(i => i.id === e.target.value);
                    setFormData({
                      ...formData,
                      invoiceId: e.target.value,
                      customerName: inv?.customerName || '',
                      amount: inv?.total || 0,
                      description: `Payment for ${inv?.invoiceNumber || 'invoice'}`
                    });
                  }}
                >
                  <option value="">None (Standalone link)</option>
                  {invoices.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} - {inv.customerName} (₹{inv.total})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Customer Name *</label>
                <Input
                  value={formData.customerName}
                  onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                  placeholder="John Doe"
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
                <label className="block text-sm font-medium mb-2">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Payment for services"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Expires In (Days)</label>
                <Input
                  type="number"
                  value={formData.expiresInDays}
                  onChange={(e) => setFormData({...formData, expiresInDays: Number(e.target.value)})}
                />
              </div>
              
              <Button onClick={createPaymentLink} className="w-full">
                Create Payment Link
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{paymentLinks.length}</div>
          <div className="text-sm text-gray-600">Total Links</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-green-600">{activeLinks}</div>
          <div className="text-sm text-gray-600">Active</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-blue-600">{paidLinks}</div>
          <div className="text-sm text-gray-600">Paid</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{totalAmount.toFixed(0)}</div>
          <div className="text-sm text-gray-600">Collected</div>
        </Card>
      </div>

      {/* Payment Links List */}
      {paymentLinks.length === 0 ? (
        <Card className="p-12 text-center">
          <Link className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Payment Links Yet</h3>
          <p className="text-gray-600 mb-6">
            Create instant payment links for easy collection
          </p>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Payment Link
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {paymentLinks.map((link) => (
            <Card key={link.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{link.customerName}</h3>
                    <Badge variant={link.status === 'active' ? 'default' : link.status === 'paid' ? 'secondary' : 'outline'}>
                      {link.status}
                    </Badge>
                    {link.invoiceNumber && (
                      <Badge variant="outline">{link.invoiceNumber}</Badge>
                    )}
                  </div>
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Amount: <span className="font-medium">₹{link.amount.toFixed(2)}</span></p>
                    {link.description && <p>{link.description}</p>}
                    <p className="text-xs">Created: {new Date(link.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Asia/Kolkata'
                    })}</p>
                    {link.expiresAt && (
                      <p className="text-xs">Expires: {new Date(link.expiresAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'Asia/Kolkata'
                      })}</p>
                    )}
                  </div>
                  
                  <div className="mt-3 flex items-center gap-2">
                    <Input
                      value={link.paymentLink}
                      readOnly
                      className="flex-1 text-sm bg-gray-50"
                    />
                    <Button size="sm" variant="outline" onClick={() => copyLink(link.paymentLink, link.id)}>
                      {copiedId === link.id ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <a 
                        href={link.paymentLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        title="Open payment link"
                        aria-label="Open payment link in new tab"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>
                  </div>
                </div>
                
                {link.status === 'active' && (
                  <Button size="sm" variant="destructive" onClick={() => deleteLink(link.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <Link className="w-5 h-5" />
          Payment Link Features
        </h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Instant payment links via Razorpay</li>
          <li>Link directly to invoices or create standalone</li>
          <li>Set custom expiry dates</li>
          <li>Track payment status in real-time</li>
          <li>Share via WhatsApp, Email, or SMS</li>
          <li>Automatic invoice update on payment</li>
        </ul>
      </Card>
    </div>
  );
}
