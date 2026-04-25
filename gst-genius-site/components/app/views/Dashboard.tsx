'use client';

import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, query, collection, where, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { generateInvoicePDF } from '@/lib/utils/pdfGenerator';
import { generateGstr1B2cCsv } from '@/lib/utils/csvGenerator';
import NotificationBell from './NotificationBell';

// A new component just for the list
interface InvoiceRowProps {
  invoice: any;
  onSelect: (id: string) => void;
  settings: any;
  user: any;
  onShare: (id: string) => void;
  onSave: (invoice: any) => void;
  userPlan: string;
  setIsUpgradeModalOpen: (open: boolean) => void;
}

const InvoiceRow = ({ invoice, onSelect, settings, user, onShare, onSave, userPlan, setIsUpgradeModalOpen }: InvoiceRowProps) => {
  const total = invoice.items.reduce((acc: number, item: { qty: number; rate: number }) => acc + (item.qty * item.rate), 0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDownload = (e: { stopPropagation: () => void; }) => {
    console.log('🖱️ Download button clicked for invoice:', invoice.id);
    e.stopPropagation();
    generateInvoicePDF(invoice, settings);
  };

  const handleEwayClick = (e: { stopPropagation: () => void; }) => {
    e.stopPropagation();
    onSelect(invoice.id);
  };

  const handleDelete = async (e: { stopPropagation: () => void; }) => {
    e.stopPropagation();
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'invoices', invoice.id));
      console.log('✅ Invoice deleted:', invoice.id);
    } catch (error) {
      console.error('❌ Error deleting invoice:', error);
      alert('Failed to delete invoice');
    }
  };

  const handleMarkAsPaid = (e: { stopPropagation: () => void; }) => {
    e.stopPropagation();
    onSave({ ...invoice, status: 'paid' });
  };

  const handleSendReminder = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation();
    const total = invoice.items.reduce((acc: number, item: { qty: number; rate: number }) => acc + (item.qty * item.rate), 0).toFixed(2);
    const dueDate = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : 'N/A';

    const message = `Hi ${invoice.customerName},\n\nThis is a friendly reminder for invoice #${invoice.invoiceNumber} for ₹${total}, which was due on ${dueDate}.\n\nPlease let us know if you have any questions.\n\nThanks,\n${settings.billerName}`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };
  
  return (
    <Card className="mb-3 transition-all hover:border-blue-500">
      <div className="space-y-3">
        {/* Top Row: Invoice Details */}
        <div className="flex justify-between items-start">
          {/* Left Side Details */}
          <div>
            <h4 className="font-semibold text-gray-900">{invoice.customerName}</h4>
            <p className="text-sm text-gray-500">
              Inv #{invoice.invoiceNumber}
            </p>
          </div>
          {/* Right Side: Amount & Date */}
          <div className="text-right">
            <div className="flex items-center justify-end gap-2 mb-1">
              <span className="font-bold text-lg text-blue-600">
                ₹{total.toFixed(2)}
              </span>
              {invoice.paymentStatus === 'paid' && (
                <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Paid</span>
              )}
              {invoice.paymentStatus === 'partial' && (
                <span className="text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Partial</span>
              )}
              {invoice.paymentStatus === 'unpaid' && (
                <span className="text-xs font-medium text-red-700 bg-red-100 px-2 py-0.5 rounded-full">Unpaid</span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              {new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}
            </p>
            {invoice.paymentStatus === 'partial' && invoice.paidAmount && (
              <p className="text-xs text-amber-600 mt-1">
                Paid: ₹{invoice.paidAmount} | Due: ₹{(total - invoice.paidAmount).toFixed(2)}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Row: ACTION BUTTONS - STACKED VERTICALLY */}
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
          {/* Row 1: Main Actions */}
          <div className="flex gap-2 flex-wrap">
            {/* Show for 'draft' invoices */}
            {(invoice.status === 'draft' || !invoice.status) && (
              <Button variant="default" size="sm" onClick={(e) => {
                e.stopPropagation();
                onSave({ ...invoice, status: 'saved' });
              }}>
                ✅ Finalize
              </Button>
            )}
            
            {/* Show for 'saved' (unpaid) invoices */}
            {invoice.status === 'saved' && (
              <>
                <Button variant="outline" size="sm" onClick={(e) => {
                  // Block WhatsApp Reminders for free and starter users (Pro+ only)
                  if (userPlan === 'free' || userPlan === 'starter') {
                    e.stopPropagation();
                    setIsUpgradeModalOpen(true);
                  } else {
                    handleSendReminder(e);
                  }
                }}>
                  💬 Reminder
                </Button>
                <Button variant="default" size="sm" onClick={handleMarkAsPaid}>
                  ✅ Mark Paid
                </Button>
              </>
            )}

            {/* Show for 'paid' invoices */}
            {invoice.status === 'paid' && (
              <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded">✅ Paid</span>
            )}
          </div>

          {/* Row 2: Secondary Actions */}
          <div className="flex gap-2 flex-wrap">
            <Button variant="ghost" size="sm" onClick={handleEwayClick}>📋 E-way</Button>
            <Button variant="ghost" size="sm" onClick={handleDownload}>📄 PDF</Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onShare(invoice.id);
              }}
              title="Share invoice"
            >
              📤 Share
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                // Payment link feature (Pro+ only)
                if (userPlan === 'free' || userPlan === 'starter') {
                  setIsUpgradeModalOpen(true);
                } else {
                  alert('💳 Payment Link: Backend ready! Generate Razorpay payment link for this invoice. Full UI coming soon!');
                }
              }}
              title="Generate Payment Link"
              className="text-green-600"
            >
              💳 Pay Link
            </Button>
            {showDeleteConfirm ? (
              <>
                <Button 
                  variant="destructive" 
                  onClick={handleDelete}
                  size="sm"
                >
                  ✓ Confirm
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm(false);
                  }}
                  size="sm"
                >
                  ✗ Cancel
                </Button>
              </>
            ) : (
              <Button 
                variant="destructive" 
                onClick={handleDelete}
                size="sm"
                title="Delete invoice"
              >
                🗑️ Delete
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const Dashboard = ({ setView, invoices, onSelectInvoice, settings, onLogout, userEmail, user, onSave, userPlan, setIsUpgradeModalOpen }: any) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [connectError, setConnectError] = useState('');
  const [connectedCA, setConnectedCA] = useState<any>(null);
  const [connecting, setConnecting] = useState(false);

  const dashboardStats = {
    drafts: invoices.filter((inv: any) => inv.status === 'draft' || !inv.status).length,
    unpaid: invoices.filter((inv: any) => inv.status === 'saved').length,
    overdue: 0,
  };

  const draftInvoices = invoices.filter((inv: any) => inv.status === 'draft' || !inv.status);
  const savedInvoices = invoices.filter((inv: any) => inv.status === 'saved' || inv.status === 'paid');

  const filteredDraftInvoices = draftInvoices.filter((inv: any) =>
    inv.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inv.invoiceNumber.includes(searchQuery)
  );

  const filteredSavedInvoices = savedInvoices.filter((inv: any) =>
    inv.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inv.invoiceNumber.includes(searchQuery)
  );

  // Load connected CA info
  useEffect(() => {
    if (!user) return;

    const loadConnectedCA = async () => {
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          const userData = userSnap.data();
          if (userData.connectedCA) {
            // Fetch CA details
            const caRef = doc(db, 'users', userData.connectedCA);
            const caSnap = await getDoc(caRef);
            if (caSnap.exists()) {
              setConnectedCA({ id: caSnap.id, ...caSnap.data() } as any);
            }
          }
        }
      } catch (error) {
        console.error('❌ Error loading connected CA:', error);
      }
    };

    loadConnectedCA();
  }, [user]);

  const handleConnectToCA = async () => {
    if (!inviteCode.trim()) {
      setConnectError('Please enter an invite code');
      return;
    }

    setConnecting(true);
    setConnectError('');

    try {
      // Find CA with this invite code
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('inviteCode', '==', inviteCode.toUpperCase()));
      const querySnap = await getDocs(q);

      if (querySnap.empty) {
        setConnectError('Invalid invite code');
        setConnecting(false);
        return;
      }

      const caDoc = querySnap.docs[0];
      const caData = caDoc.data();

      if (caData.role !== 'ca') {
        setConnectError('This code does not belong to a CA account');
        setConnecting(false);
        return;
      }

      // Check if CA has reached their client limit
      if (caData.clientLimit) {
        // Count existing clients
        const clientsQuery = query(usersRef, where('connectedCA', '==', caDoc.id));
        const clientsSnap = await getDocs(clientsQuery);
        
        if (clientsSnap.size >= caData.clientLimit) {
          setConnectError(`This CA has reached their client limit (${caData.clientLimit} clients). Ask them to upgrade their plan.`);
          setConnecting(false);
          return;
        }
      }

      // Update client's document with connectedCA
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, { connectedCA: caDoc.id }, { merge: true });

      setConnectedCA({ id: caDoc.id, ...caData });
      setShowConnectModal(false);
      setInviteCode('');
      alert('Successfully connected to CA!');
    } catch (error) {
      console.error('❌ Error connecting to CA:', error);
      setConnectError('Failed to connect. Please try again.');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectCA = async () => {
    if (!window.confirm('Are you sure you want to disconnect from your CA?')) {
      return;
    }

    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, { connectedCA: null }, { merge: true });
      setConnectedCA(null);
      alert('Disconnected from CA');
    } catch (error) {
      console.error('❌ Error disconnecting:', error);
      alert('Failed to disconnect');
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-gray-200 overflow-x-hidden">
        <div className="flex flex-col gap-3 mb-1">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-foreground">Dashboard</h1>
            </div>
            
            <div className="flex items-center gap-2">
              {/* --- NOTIFICATION BELL --- */}
              <NotificationBell user={user} userRole="client" />
            </div>
          </div>
          
          {/* --- ACTION BUTTONS ROW (Clean & Organized) --- */}
          <div className="flex flex-wrap gap-2">
            {/* --- BASIC FEATURES (Always Visible) --- */}
            <Button
              variant="outline"
              onClick={() => setView('analytics')}
              size="sm"
              title="Analytics"
              className="text-xs sm:text-sm"
            >
              📊 Analytics
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setView('reports')}
              size="sm"
              title="Financial Reports"
              className="text-xs sm:text-sm"
            >
              📄 Reports
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setView('purchases')}
              size="sm"
              title="Purchases"
              className="text-xs sm:text-sm"
            >
              🛒 Purchases
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setView('customers')}
              size="sm"
              title="Customers"
              className="text-xs sm:text-sm"
            >
              👥 Customers
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setView('profile')}
              size="sm"
              title="Profile"
              className="text-xs sm:text-sm"
            >
              👤 Profile
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setView('settings')}
              size="sm"
              title="Settings"
              className="text-xs sm:text-sm"
            >
              ⚙️ Settings
            </Button>
            
            {/* --- EXTRAS DROPDOWN (Client Features Only) --- */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="default"
                  size="sm"
                  className="text-xs sm:text-sm bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                  ✨ Extras <ChevronDown className="ml-1 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => setView('recurring')}>
                  <span className="mr-2">🔄</span> Recurring Invoices
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView('quotations')}>
                  <span className="mr-2">📋</span> Quotations
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView('inventory')}>
                  <span className="mr-2">📦</span> Inventory Management
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setView('tds')}>
                  <span className="mr-2">🧮</span> TDS Tracking
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView('currency')}>
                  <span className="mr-2">💱</span> Multi-Currency
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView('payment_links')}>
                  <span className="mr-2">💳</span> Payment Links
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView('whatsapp')}>
                  <span className="mr-2">💬</span> WhatsApp
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:gap-0">
          {/* --- NEW STATS CARDS - RESPONSIVE GRID --- */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4 mt-4">
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium text-blue-700 flex items-center gap-1">
                  📝 <span>Draft Invoices</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <p className="text-2xl sm:text-3xl font-bold text-blue-600">{dashboardStats.drafts}</p>
              </CardContent>
            </Card>
            <Card className="bg-orange-50 border-orange-200">
              <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium text-orange-700 flex items-center gap-1">
                  ⏳ <span>Unpaid</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <p className="text-2xl sm:text-3xl font-bold text-orange-600">{dashboardStats.unpaid}</p>
              </CardContent>
            </Card>
            <Card className="bg-red-50 border-red-200">
              <CardHeader className="pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium text-red-700 flex items-center gap-1">
                  ⚠️ <span>Overdue</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <p className="text-2xl sm:text-3xl font-bold text-red-600">{dashboardStats.overdue}</p>
              </CardContent>
            </Card>
          </div>
          
          {/* Email - Below stats on mobile */}
          <p className="text-xs text-gray-500 mt-2 sm:mt-1 text-center sm:text-right">
            {userEmail}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6 space-y-4 overflow-x-hidden">
        <Input 
          placeholder="Search by customer or invoice #" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        
        {/* CA Connection Card */}
        {connectedCA ? (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Connected to CA</p>
                  <p className="font-semibold text-slate-900">{connectedCA.email}</p>
                  <p className="text-xs text-slate-400 mt-1">Your CA can view your invoices</p>
                </div>
                <Button variant="destructive" size="sm" onClick={handleDisconnectCA}>
                  Disconnect
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              {showConnectModal ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">Connect to Your CA</h3>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setShowConnectModal(false);
                        setInviteCode('');
                        setConnectError('');
                      }}
                    >
                      ✕
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500">Enter your CA's invite code to share your invoices</p>
                  <Input
                    placeholder="Enter invite code (e.g., A2B4N9)"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="uppercase"
                  />
                  {connectError && (
                    <p className="text-sm text-red-500">{connectError}</p>
                  )}
                  <Button 
                    onClick={handleConnectToCA} 
                    disabled={connecting}
                    className="w-full"
                  >
                    {connecting ? 'Connecting...' : 'Connect to CA'}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">Share with your CA</p>
                    <p className="text-sm text-slate-500">Connect to let your accountant view invoices</p>
                  </div>
                  <Button onClick={() => setShowConnectModal(true)} variant="outline">
                    Connect
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* --- WRAP BUTTONS IN A FLEX CONTAINER --- */}
        <div className="flex flex-col space-y-3">
          <Button className="w-full text-base font-semibold" onClick={() => {
            // Paywall logic for different plans
            if (userPlan === 'free' && invoices.length >= 5) {
              setIsUpgradeModalOpen(true);
            } else if (userPlan === 'starter' && invoices.length >= 50) {
              setIsUpgradeModalOpen(true);
            } else {
              // Pro, Business, CA, Enterprise have unlimited invoices
              setView('create_invoice');
            }
          }}>
            ➕ Create New Invoice
          </Button>
          {/* --- NEW EXPORT BUTTON --- */}
          <Button 
            variant="outline" 
            className="w-full text-base"
            onClick={() => generateGstr1B2cCsv(invoices)}
          >
            📥 Export GSTR-1
          </Button>
        </div>
        
        {/* --- ACTION REQUIRED SECTION --- */}
        <div className="mt-6">
          <h3 className="text-base sm:text-lg font-semibold mb-2">Action Required (Drafts)</h3>
          {filteredDraftInvoices.length > 0 ? (
            <div className="space-y-3">
              {filteredDraftInvoices.map((inv: { id: string; }) => (
                <InvoiceRow
                  key={inv.id}
                  invoice={inv}
                  onSelect={onSelectInvoice}
                  settings={settings}
                  user={user}
                  onSave={onSave}
                  onShare={(invId: string) => {
                    onSelectInvoice(invId);
                    setView('share_invoice');
                  }}
                  userPlan={userPlan}
                  setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-6">
                <p className="text-slate-500 text-center">All done! No drafts pending.</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* --- COMPLETED INVOICES SECTION --- */}
        <div className="mt-6">
          <h3 className="text-base sm:text-lg font-semibold mb-2">Completed Invoices</h3>
          {filteredSavedInvoices.length > 0 ? (
            <div className="space-y-3">
              {filteredSavedInvoices.map((inv: { id: string; }) => (
                <InvoiceRow
                  key={inv.id}
                  invoice={inv}
                  onSelect={onSelectInvoice}
                  settings={settings}
                  user={user}
                  onSave={onSave}
                  onShare={(invId: string) => {
                    onSelectInvoice(invId);
                    setView('share_invoice');
                  }}
                  userPlan={userPlan}
                  setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-6">
                <p className="text-slate-500 text-center">No completed invoices found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
