// src/views/ShareInvoice.jsx
import React, { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';

const ShareInvoice = ({ setView, invoice, user, settings }) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [expiryDays, setExpiryDays] = useState('7');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleShare = async () => {
    setError('');
    setSuccess('');

    if (!recipientEmail.trim()) {
      setError('Please enter recipient email');
      return;
    }

    if (!recipientEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      const shareData = {
        invoiceId: invoice.id,
        ownerId: user.uid,
        ownerEmail: user.email,
        recipientEmail: recipientEmail.trim().toLowerCase(),
        message: message.trim(),
        invoiceData: invoice,
        settingsData: settings,
        active: true,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + parseInt(expiryDays) * 24 * 60 * 60 * 1000).toISOString(),
        views: 0,
      };

      await addDoc(collection(db, 'sharedInvoices'), shareData);

      setSuccess(`Invoice shared successfully with ${recipientEmail}!`);
      setRecipientEmail('');
      setMessage('');
      
      // Redirect back after 2 seconds
      setTimeout(() => {
        setView('dashboard');
      }, 2000);
    } catch (err) {
      console.error('❌ Error sharing invoice:', err);
      setError('Failed to share invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const total = invoice.items.reduce((acc, item) => acc + (item.qty * item.rate), 0);

  return (
    <AnimatedPage>
      <div className="p-6 overflow-x-hidden max-w-full">
        {/* Header */}
        <div className="flex items-center mb-6">
          <Button variant="outline" onClick={() => setView('dashboard')}>
            ← Back
          </Button>
          <h2 className="text-2xl font-bold ml-4 text-gray-900">Share Invoice</h2>
        </div>

        {/* Invoice Summary */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Invoice Details</CardTitle>
            <CardDescription>You're about to share this invoice</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">Invoice #:</span>
                <span className="font-semibold">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Customer:</span>
                <span className="font-semibold">{invoice.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Date:</span>
                <span className="font-semibold">
                  {new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total:</span>
                <span className="font-semibold text-blue-600">₹{total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Share Form */}
        <Card>
          <CardHeader>
            <CardTitle>Share Settings</CardTitle>
            <CardDescription>Configure sharing options</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Recipient Email *
                </label>
                <Input
                  type="email"
                  placeholder="recipient@example.com"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Message (Optional)
                </label>
                <Input
                  placeholder="Add a personal message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Link Expiry
                </label>
                <select
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                >
                  <option value="1">1 day</option>
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="365">1 year</option>
                </select>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  ℹ️ The recipient will receive a secure link to view this invoice. 
                  They won't need to create an account.
                </p>
              </div>

              {error && <p className="text-sm text-red-500">{error}</p>}
              {success && <p className="text-sm text-green-600">{success}</p>}

              <Button 
                onClick={handleShare} 
                disabled={loading}
                className="w-full"
              >
                {loading ? 'Sharing...' : 'Share Invoice'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="mt-4 border-slate-200">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-slate-500 mt-0.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-slate-700">Secure Sharing</p>
                <p className="text-xs text-slate-500 mt-1">
                  Shared invoices are protected and only accessible to the specified recipient. 
                  Links expire automatically and you can revoke access anytime.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AnimatedPage>
  );
};

export default ShareInvoice;
