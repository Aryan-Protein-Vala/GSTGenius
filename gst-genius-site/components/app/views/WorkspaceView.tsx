'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebaseConfig';
import { collection, query, orderBy, onSnapshot, addDoc, doc, getDoc, setDoc, deleteDoc, updateDoc, serverTimestamp, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, ArrowLeft, FileText, Plus, Building2, Crown, UserCheck, Eye, Mail, Trash2, Copy, UserPlus, Shield, Edit3, Activity, Bell, UserCircle, ShoppingCart, Download, ExternalLink } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import type { Organization, TeamMember } from '@/lib/types/team';
import teamService from '@/lib/teamService';

interface WorkspaceViewProps {
  user: any;
  organizationId: string;
  onBack: () => void;
}

export default function WorkspaceView({ user, organizationId, onBack }: WorkspaceViewProps) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [currentMember, setCurrentMember] = useState<TeamMember | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [unreadActivities, setUnreadActivities] = useState(0);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [invoiceFormData, setInvoiceFormData] = useState({
    invoiceNumber: 'INV-001',
    invoiceDate: new Date().toISOString().split('T')[0],
    customerName: '',
    customerGstin: '',
    customerAddress: '',
    items: [{ id: 1, desc: '', qty: 1, rate: 0, taxRate: 18, hsn: '' }],
    status: 'draft',
    paymentStatus: 'unpaid',
  });
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerGSTIN, setNewCustomerGSTIN] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (!user || !organizationId) return;

    const loadWorkspaceData = async () => {
      try {
        // Load organization
        const orgRef = doc(db, 'organizations', organizationId);
        const orgSnap = await getDoc(orgRef);
        
        if (orgSnap.exists()) {
          setOrganization({ id: orgSnap.id, ...orgSnap.data() } as Organization);
        }

        // Load current user's member data
        const memberRef = doc(db, 'organizations', organizationId, 'members', user.uid);
        const memberSnap = await getDoc(memberRef);
        
        if (memberSnap.exists()) {
          setCurrentMember({ id: memberSnap.id, ...memberSnap.data() } as TeamMember);
        }

        // Load all team members
        const membersQuery = query(
          collection(db, 'organizations', organizationId, 'members'),
          orderBy('joinedAt', 'desc')
        );
        
        const unsubMembers = onSnapshot(membersQuery, (snapshot) => {
          const members = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data()
          })) as TeamMember[];
          setTeamMembers(members);
        });

        // Load team invoices
        const invoicesQuery = query(
          collection(db, 'organizations', organizationId, 'invoices'),
          orderBy('invoiceDate', 'desc')
        );
        
        const unsubInvoices = onSnapshot(invoicesQuery, (snapshot) => {
          const invs = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data()
          }));
          console.log('✅ Loaded team invoices:', invs.length);
          setInvoices(invs);
        }, (error) => {
          console.error('❌ Error loading team invoices:', error);
        });

        // Load team customers
        const customersQuery = query(
          collection(db, 'organizations', organizationId, 'customers'),
          orderBy('createdAt', 'desc')
        );
        
        const unsubCustomers = onSnapshot(customersQuery, (snapshot) => {
          const custs = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data()
          }));
          console.log('✅ Loaded team customers:', custs.length);
          setCustomers(custs);
        });

        // Load activities from Firestore
        const activitiesQuery = query(
          collection(db, 'organizations', organizationId, 'activities'),
          orderBy('timestamp', 'desc')
        );
        
        const unsubActivities = onSnapshot(activitiesQuery, (snapshot) => {
          const acts = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data()
          })) as any[];
          console.log('✅ Loaded activities:', acts.length);
          setActivities(acts);
          // Count unread activities (created in last 24 hours that user hasn't seen)
          const now = new Date();
          const unread = acts.filter((act: any) => {
            const actTime = act.timestamp?.toDate?.();
            if (!actTime) return false;
            const hoursDiff = (now.getTime() - actTime.getTime()) / (1000 * 60 * 60);
            return hoursDiff < 24 && act.userId !== user.uid; // New and not created by current user
          }).length;
          setUnreadActivities(unread);
        }, (error) => {
          console.error('❌ Error loading activities:', error);
          // If activities collection doesn't exist yet, just set empty array
          setActivities([]);
          setUnreadActivities(0);
        });

        setLoading(false);

        return () => {
          unsubMembers();
          unsubInvoices();
          unsubCustomers();
          unsubActivities();
        };
      } catch (error) {
        console.error('Error loading workspace:', error);
        setLoading(false);
      }
    };

    loadWorkspaceData();
  }, [user, organizationId]);

  const isAdmin = () => currentMember?.role === 'admin';
  const canEdit = () => currentMember?.role === 'admin' || currentMember?.role === 'member';

  const logActivity = async (action: string, target: string, type: string) => {
    try {
      await addDoc(collection(db, 'organizations', organizationId, 'activities'), {
        userId: user.uid,
        userName: user.displayName || user.email || 'Team Member',
        action,
        target,
        type,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const addInvoiceItem = () => {
    setInvoiceFormData(prev => ({
      ...prev,
      items: [...prev.items, { id: Date.now(), desc: '', qty: 1, rate: 0, taxRate: 18, hsn: '' }]
    }));
  };

  const removeInvoiceItem = (id: number) => {
    if (invoiceFormData.items.length === 1) return;
    setInvoiceFormData(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const calculateInvoiceTotals = () => {
    let subtotal = 0;
    let tax = 0;
    invoiceFormData.items.forEach(item => {
      const itemTotal = item.qty * item.rate;
      subtotal += itemTotal;
      tax += itemTotal * (item.taxRate / 100);
    });
    return { subtotal, tax, total: subtotal + tax };
  };

  const handleCreateInvoice = async () => {
    if (!canEdit()) {
      toast('Permission Denied', 'You do not have permission to create invoices', 'error');
      return;
    }

    if (!invoiceFormData.invoiceNumber.trim() || !invoiceFormData.customerName.trim()) {
      toast('Invalid Data', 'Please enter invoice number and customer name', 'error');
      return;
    }

    try {
      const totals = calculateInvoiceTotals();
      const invoiceData = {
        ...invoiceFormData,
        subtotal: totals.subtotal,
        taxAmount: totals.tax,
        totalAmount: totals.total,
        createdBy: user.uid,
        createdByName: user.displayName || user.email || 'Team Member',
        createdAt: new Date(),
        updatedAt: new Date(),
        billerName: organization?.settings?.businessName || organization?.name || 'Team',
        billerGstin: organization?.settings?.gstin || '',
        billerAddress: organization?.settings?.address || '',
      };

      await addDoc(collection(db, 'organizations', organizationId, 'invoices'), invoiceData);
      
      // Log activity
      await logActivity('created invoice', invoiceFormData.invoiceNumber.trim(), 'invoice');
      
      toast('Invoice Created', 'Team invoice created successfully', 'success');
      setInvoiceFormData({
        invoiceNumber: 'INV-' + (Date.now() % 10000),
        invoiceDate: new Date().toISOString().split('T')[0],
        customerName: '',
        customerGstin: '',
        customerAddress: '',
        items: [{ id: 1, desc: '', qty: 1, rate: 0, taxRate: 18, hsn: '' }],
        status: 'draft',
        paymentStatus: 'unpaid',
      });
      setShowInvoiceDialog(false);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast('Error', 'Failed to create invoice', 'error');
    }
  };

  const handleMarkAsPaid = async (invoiceId: string, invoiceNumber: string) => {
    if (!canEdit()) {
      toast('Permission Denied', 'You do not have permission to update invoices', 'error');
      return;
    }

    try {
      await updateDoc(doc(db, 'organizations', organizationId, 'invoices', invoiceId), {
        paymentStatus: 'paid',
        status: 'paid',
        paidAmount: invoices.find(inv => inv.id === invoiceId)?.totalAmount || 0,
        paymentDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      });
      
      await logActivity('marked invoice as paid', invoiceNumber, 'invoice');
      toast('Invoice Updated', 'Invoice marked as paid', 'success');
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast('Error', 'Failed to update invoice', 'error');
    }
  };

  const handleDeleteInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!isAdmin()) {
      toast('Permission Denied', 'Only admins can delete invoices', 'error');
      return;
    }

    if (!window.confirm(`Delete invoice ${invoiceNumber}?`)) return;

    try {
      await deleteDoc(doc(db, 'organizations', organizationId, 'invoices', invoiceId));
      await logActivity('deleted invoice', invoiceNumber, 'invoice');
      toast('Invoice Deleted', 'Invoice deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast('Error', 'Failed to delete invoice', 'error');
    }
  };

  const handleDeleteCustomer = async (customerId: string, customerName: string) => {
    if (!isAdmin()) {
      toast('Permission Denied', 'Only admins can delete customers', 'error');
      return;
    }

    if (!window.confirm(`Delete customer ${customerName}?`)) return;

    try {
      await deleteDoc(doc(db, 'organizations', organizationId, 'customers', customerId));
      await logActivity('deleted customer', customerName, 'customer');
      toast('Customer Deleted', 'Customer deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting customer:', error);
      toast('Error', 'Failed to delete customer', 'error');
    }
  };

  const handleDownloadInvoice = (invoice: any) => {
    // Simple text-based invoice preview for now
    const content = `
INVOICE: ${invoice.invoiceNumber}
Date: ${invoice.invoiceDate}

Biller: ${invoice.billerName}
GSTIN: ${invoice.billerGstin}

Customer: ${invoice.customerName}
GSTIN: ${invoice.customerGstin}
Address: ${invoice.customerAddress}

ITEMS:
${invoice.items?.map((item: any, i: number) => 
  `${i+1}. ${item.desc} (HSN: ${item.hsn})
   Qty: ${item.qty} × ₹${item.rate} = ₹${item.qty * item.rate}
   Tax: ${item.taxRate}%`
).join('\n')}

Subtotal: ₹${invoice.subtotal}
Tax: ₹${invoice.taxAmount}
Total: ₹${invoice.totalAmount}

Status: ${invoice.paymentStatus}
`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Downloaded', 'Invoice downloaded as text file', 'success');
  };

  const [previewInvoice, setPreviewInvoice] = useState<any>(null);

  const handleCreateCustomer = async () => {
    if (!canEdit()) {
      toast('Permission Denied', 'You do not have permission to add customers', 'error');
      return;
    }

    if (!newCustomerName.trim()) {
      toast('Invalid Data', 'Please enter customer name', 'error');
      return;
    }

    try {
      const customerData = {
        name: newCustomerName.trim(),
        email: newCustomerEmail.trim(),
        phone: newCustomerPhone.trim(),
        gstin: newCustomerGSTIN.trim().toUpperCase(),
        createdBy: user.uid,
        createdByName: user.displayName || user.email || 'Team Member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'organizations', organizationId, 'customers'), customerData);
      
      // Log activity
      await logActivity('added customer', newCustomerName.trim(), 'customer');
      
      toast('Customer Added', 'Customer added successfully', 'success');
      setNewCustomerName('');
      setNewCustomerEmail('');
      setNewCustomerPhone('');
      setNewCustomerGSTIN('');
      setShowCustomerDialog(false);
    } catch (error) {
      console.error('Error adding customer:', error);
      toast('Error', 'Failed to add customer', 'error');
    }
  };

  const copyInviteCode = () => {
    if (organization?.inviteCode) {
      navigator.clipboard.writeText(organization.inviteCode);
      toast('Copied!', 'Invite code copied to clipboard', 'success');
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!isAdmin()) {
      toast('Permission Denied', 'Only admins can remove members', 'error');
      return;
    }

    if (!window.confirm(`Remove ${memberName} from the workspace?`)) return;

    try {
      await teamService.removeTeamMember(organizationId, memberId);
      toast('Member Removed', `${memberName} has been removed`, 'success');
      logActivity('removed member', memberName, 'member');
    } catch (error) {
      console.error('Error removing member:', error);
      toast('Error', 'Failed to remove member', 'error');
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    if (!isAdmin()) {
      toast('Permission Denied', 'Only admins can change roles', 'error');
      return;
    }

    try {
      await teamService.updateMemberRole(organizationId, memberId, newRole as any);
      toast('Role Updated', 'Member role has been updated', 'success');
      logActivity('changed role to', newRole, 'member');
    } catch (error) {
      console.error('Error updating role:', error);
      toast('Error', 'Failed to update role', 'error');
    }
  };

  const getRoleBadge = (role: string) => {
    const variants = {
      admin: { icon: Crown, color: 'bg-purple-100 text-purple-700 border-purple-300' },
      member: { icon: UserCheck, color: 'bg-blue-100 text-blue-700 border-blue-300' },
      viewer: { icon: Eye, color: 'bg-gray-100 text-gray-700 border-gray-300' },
    };
    
    const variant = variants[role as keyof typeof variants] || variants.member;
    const Icon = variant.icon;
    
    return (
      <Badge className={`${variant.color} flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="text-center py-12">
        <p>Workspace not found</p>
        <Button onClick={onBack} className="mt-4">Go Back</Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button onClick={onBack} variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Exit Workspace
          </Button>
          <div className="h-8 w-px bg-gray-300"></div>
          <div>
            <div className="flex items-center gap-3">
              <Building2 className="w-8 h-8 text-purple-600" />
              <div>
                <h2 className="text-2xl font-bold">{organization.name}</h2>
                <p className="text-sm text-gray-600">
                  Team Workspace • {getRoleBadge(currentMember?.role || 'member')}
                </p>
              </div>
            </div>
          </div>
        </div>
        
{canEdit() && (
          <Dialog open={showInvoiceDialog} onOpenChange={setShowInvoiceDialog}>
            <DialogTrigger asChild>
              <Button className="bg-purple-600 hover:bg-purple-700">
                <Plus className="w-4 h-4 mr-2" />
                Create Team Invoice
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Team Invoice</DialogTitle>
                <DialogDescription>
                  Create a comprehensive invoice for your team workspace
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {/* Invoice Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Invoice Number *</label>
                    <Input
                      placeholder="INV-001"
                      value={invoiceFormData.invoiceNumber}
                      onChange={(e) => setInvoiceFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Invoice Date</label>
                    <Input
                      type="date"
                      value={invoiceFormData.invoiceDate}
                      onChange={(e) => setInvoiceFormData(prev => ({ ...prev, invoiceDate: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Customer Details */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-3">Customer Details</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Customer Name *</label>
                      <Input
                        placeholder="ABC Corp"
                        value={invoiceFormData.customerName}
                        onChange={(e) => setInvoiceFormData(prev => ({ ...prev, customerName: e.target.value }))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Customer GSTIN</label>
                        <Input
                          placeholder="27AABCT1234E1Z5"
                          value={invoiceFormData.customerGstin}
                          onChange={(e) => setInvoiceFormData(prev => ({ ...prev, customerGstin: e.target.value.toUpperCase() }))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Customer Address</label>
                        <Input
                          placeholder="123 Main St, City"
                          value={invoiceFormData.customerAddress}
                          onChange={(e) => setInvoiceFormData(prev => ({ ...prev, customerAddress: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>

{/* Items */}
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">Items</h3>
                    <Button size="sm" onClick={addInvoiceItem} variant="outline">
                      <Plus className="w-4 h-4 mr-1" /> Add Item
                    </Button>
                  </div>
                  
                  {/* Column Headers */}
                  <div className="grid grid-cols-12 gap-2 mb-2 px-2 text-xs font-semibold text-gray-600">
                    <div className="col-span-4">Description</div>
                    <div className="col-span-2">HSN Code</div>
                    <div className="col-span-2">Quantity</div>
                    <div className="col-span-2">Rate (₹)</div>
                    <div className="col-span-1">GST %</div>
                    <div className="col-span-1"></div>
                  </div>
                  
                  <div className="space-y-2">
                    {invoiceFormData.items.map((item, idx) => (
                      <div key={item.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-gray-50 rounded">
                        <Input
                          placeholder="e.g., Consulting Services"
                          className="col-span-4"
                          value={item.desc}
                          onChange={(e) => {
                            const newItems = [...invoiceFormData.items];
                            newItems[idx].desc = e.target.value;
                            setInvoiceFormData(prev => ({ ...prev, items: newItems }));
                          }}
                        />
                        <Input
                          placeholder="e.g., 1234"
                          className="col-span-2"
                          value={item.hsn}
                          onChange={(e) => {
                            const newItems = [...invoiceFormData.items];
                            newItems[idx].hsn = e.target.value;
                            setInvoiceFormData(prev => ({ ...prev, items: newItems }));
                          }}
                        />
                        <Input
                          type="number"
                          placeholder="e.g., 2"
                          className="col-span-2"
                          value={item.qty}
                          onChange={(e) => {
                            const newItems = [...invoiceFormData.items];
                            newItems[idx].qty = parseFloat(e.target.value) || 0;
                            setInvoiceFormData(prev => ({ ...prev, items: newItems }));
                          }}
                        />
                        <Input
                          type="number"
                          placeholder="e.g., 5000"
                          className="col-span-2"
                          value={item.rate}
                          onChange={(e) => {
                            const newItems = [...invoiceFormData.items];
                            newItems[idx].rate = parseFloat(e.target.value) || 0;
                            setInvoiceFormData(prev => ({ ...prev, items: newItems }));
                          }}
                        />
                        <Select
                          value={item.taxRate.toString()}
                          onValueChange={(value) => {
                            const newItems = [...invoiceFormData.items];
                            newItems[idx].taxRate = parseFloat(value);
                            setInvoiceFormData(prev => ({ ...prev, items: newItems }));
                          }}
                        >
                          <SelectTrigger className="col-span-1">
                            <SelectValue placeholder="GST%" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">0%</SelectItem>
                            <SelectItem value="5">5%</SelectItem>
                            <SelectItem value="12">12%</SelectItem>
                            <SelectItem value="18">18%</SelectItem>
                            <SelectItem value="28">28%</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="col-span-1"
                          onClick={() => removeInvoiceItem(item.id)}
                          disabled={invoiceFormData.items.length === 1}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="border-t pt-4">
                  <div className="bg-gray-50 p-3 rounded space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal:</span>
                      <span className="font-semibold">₹{calculateInvoiceTotals().subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tax:</span>
                      <span className="font-semibold">₹{calculateInvoiceTotals().tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-1">
                      <span>Total:</span>
                      <span>₹{calculateInvoiceTotals().total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={handleCreateInvoice} 
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  disabled={!invoiceFormData.invoiceNumber.trim() || !invoiceFormData.customerName.trim()}
                >
                  Create Invoice
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Tabs for different sections */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">
            <Activity className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="invoices">
            <FileText className="w-4 h-4 mr-2" />
            Invoices ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="customers">
            <UserCircle className="w-4 h-4 mr-2" />
            Customers ({customers.length})
          </TabsTrigger>
          <TabsTrigger value="members">
            <Users className="w-4 h-4 mr-2" />
            Members ({teamMembers.length})
          </TabsTrigger>
          <TabsTrigger value="activity" className="relative">
            <Bell className="w-4 h-4 mr-2" />
            Activity
            {unreadActivities > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {unreadActivities}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Total Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{invoices.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Total Customers</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{customers.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Team Members</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{teamMembers.length}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Team Invoices ({invoices.length})
              </CardTitle>
              <CardDescription>Shared invoices across the team</CardDescription>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No team invoices yet</p>
                  <p className="text-sm mt-1">Create your first team invoice to get started</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{invoice.invoiceNumber}</p>
                            <Badge variant={invoice.paymentStatus === 'paid' ? 'default' : 'outline'}>
                              {invoice.paymentStatus || 'unpaid'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">
                            {invoice.customerName || 'No customer'} • Created by {invoice.createdByName || 'Team Member'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString() : 'No date'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right mr-3">
                            <p className="font-semibold text-lg">₹{(invoice.totalAmount || 0).toFixed(2)}</p>
                            {invoice.items && (
                              <p className="text-xs text-gray-500">{invoice.items.length} items</p>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewInvoice(invoice)}
                              title="Preview Invoice"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDownloadInvoice(invoice)}
                              title="Download Invoice"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            {invoice.paymentStatus !== 'paid' && canEdit() && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleMarkAsPaid(invoice.id, invoice.invoiceNumber)}
                                title="Mark as Paid"
                              >
                                ✓ Paid
                              </Button>
                            )}
                            {isAdmin() && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteInvoice(invoice.id, invoice.invoiceNumber)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Delete Invoice"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Customers Tab */}
        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <UserCircle className="w-5 h-5" />
                    Team Customers ({customers.length})
                  </CardTitle>
                  <CardDescription>Shared customer database</CardDescription>
                </div>
                
                {canEdit() && (
                  <Dialog open={showCustomerDialog} onOpenChange={setShowCustomerDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Customer
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Customer</DialogTitle>
                        <DialogDescription>
                          Add a customer to your team workspace
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Customer Name *</label>
                          <Input
                            placeholder="e.g., Tech Solutions Pvt Ltd"
                            value={newCustomerName}
                            onChange={(e) => setNewCustomerName(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Email</label>
                          <Input
                            type="email"
                            placeholder="e.g., contact@techsolutions.com"
                            value={newCustomerEmail}
                            onChange={(e) => setNewCustomerEmail(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Phone</label>
                          <Input
                            placeholder="e.g., +91 9876543210"
                            value={newCustomerPhone}
                            onChange={(e) => setNewCustomerPhone(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">GSTIN</label>
                          <Input
                            placeholder="e.g., 27AABCT1234E1Z5"
                            value={newCustomerGSTIN}
                            onChange={(e) => setNewCustomerGSTIN(e.target.value.toUpperCase())}
                            maxLength={15}
                          />
                        </div>
                        
                        <Button 
                          onClick={handleCreateCustomer} 
                          className="w-full bg-green-600 hover:bg-green-700"
                          disabled={!newCustomerName.trim()}
                        >
                          Add Customer
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {customers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <UserCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No customers yet</p>
                  <p className="text-sm mt-1">Add your first customer to start</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {customers.map((customer) => (
                    <div key={customer.id} className="p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-semibold">{customer.name}</p>
                          <p className="text-sm text-gray-600">{customer.email || customer.phone || 'No contact info'}</p>
                          {customer.gstin && (
                            <p className="text-xs text-gray-500 mt-1">GSTIN: {customer.gstin}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {customer.gstin && (
                            <Badge variant="outline" className="text-xs">
                              GST Registered
                            </Badge>
                          )}
                          {isAdmin() && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Delete Customer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Members Tab */}
        <TabsContent value="members" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Team Members ({teamMembers.length}/{organization.maxUsers})
                  </CardTitle>
                  <CardDescription>Manage your team and invite new members</CardDescription>
                </div>
                
                {isAdmin() && (
                  <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-purple-600 hover:bg-purple-700">
                        <UserPlus className="w-4 h-4 mr-2" />
                        Invite Members
                      </Button>
                    </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Invite Team Members</DialogTitle>
                    <DialogDescription>
                      Share this code with people you want to add to your workspace
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                      <p className="text-sm text-gray-600 mb-2">Your Workspace Invite Code:</p>
                      <p className="text-3xl font-bold text-purple-700 tracking-wider text-center">
                        {organization.inviteCode || 'Loading...'}
                      </p>
                      <p className="text-xs text-gray-500 mt-2 text-center">
                        This code never expires and can be shared with multiple people
                      </p>
                    </div>
                    
                    <Button onClick={copyInviteCode} className="w-full">
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Invite Code
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {teamMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{member.name}</p>
                    {member.userId === organization.ownerId && (
                      <Badge variant="outline" className="text-xs">Owner</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{member.email}</p>
                </div>
                
                <div className="flex items-center gap-2">
                  {isAdmin() && member.userId !== user.uid ? (
                    <>
                      <Select
                        value={member.role}
                        onValueChange={(newRole) => handleChangeRole(member.id, newRole)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">
                            <div className="flex items-center gap-1">
                              <Crown className="w-3 h-3" />
                              Admin
                            </div>
                          </SelectItem>
                          <SelectItem value="member">
                            <div className="flex items-center gap-1">
                              <UserCheck className="w-3 h-3" />
                              Member
                            </div>
                          </SelectItem>
                          <SelectItem value="viewer">
                            <div className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              Viewer
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      
                      {member.userId !== organization.ownerId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveMember(member.id, member.name)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </>
                  ) : (
                    getRoleBadge(member.role)
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Role Permission Info */}
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm font-semibold text-blue-900 mb-2">🔒 Role Permissions:</p>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• <strong>Admin:</strong> Full access - manage members, create/edit/delete</li>
              <li>• <strong>Member:</strong> Can create and edit invoices, customers</li>
              <li>• <strong>Viewer:</strong> Read-only access to all data</li>
            </ul>
          </div>
        </CardContent>
      </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5" />
                    Activity Feed
                  </CardTitle>
                  <CardDescription>All workspace activity and notifications</CardDescription>
                </div>
                {unreadActivities > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setUnreadActivities(0)}
                  >
                    Mark All as Read
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Bell className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-semibold">No Activity Yet</p>
                  <p className="text-sm mt-2">Start creating invoices, adding customers, or managing members to see activity here</p>
                  <p className="text-xs mt-4 text-gray-400">All team actions will be logged and displayed in real-time</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-3 h-3 rounded-full bg-purple-600"></div>
                      <div className="flex-1">
                        <p className="text-sm">
                          <strong>{activity.userName || 'Team Member'}</strong> {activity.action} <strong>{activity.target}</strong>
                        </p>
                        <p className="text-xs text-gray-500">
                          {activity.timestamp?.toDate?.() ? activity.timestamp.toDate().toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                            timeZone: 'Asia/Kolkata'
                          }) : 'Recently'}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">{activity.type}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invoice Preview Dialog */}
      {previewInvoice && (
        <Dialog open={!!previewInvoice} onOpenChange={() => setPreviewInvoice(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
              <DialogDescription>
                {previewInvoice.invoiceNumber} - {previewInvoice.customerName}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Biller & Customer Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-2">From:</h3>
                  <p className="text-sm">{previewInvoice.billerName}</p>
                  <p className="text-xs text-gray-600">GSTIN: {previewInvoice.billerGstin || 'N/A'}</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">To:</h3>
                  <p className="text-sm">{previewInvoice.customerName}</p>
                  <p className="text-xs text-gray-600">GSTIN: {previewInvoice.customerGstin || 'N/A'}</p>
                  <p className="text-xs text-gray-600">{previewInvoice.customerAddress}</p>
                </div>
              </div>

              <div className="border-t pt-3">
                <div className="flex justify-between text-sm">
                  <span>Invoice Date:</span>
                  <span>{previewInvoice.invoiceDate}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Status:</span>
                  <Badge variant={previewInvoice.paymentStatus === 'paid' ? 'default' : 'outline'}>
                    {previewInvoice.paymentStatus}
                  </Badge>
                </div>
              </div>

              {/* Items Table */}
              <div className="border-t pt-3">
                <h3 className="font-semibold mb-3">Items</h3>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left p-2">Description</th>
                      <th className="text-left p-2">HSN</th>
                      <th className="text-right p-2">Qty</th>
                      <th className="text-right p-2">Rate</th>
                      <th className="text-right p-2">Tax%</th>
                      <th className="text-right p-2">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewInvoice.items?.map((item: any, idx: number) => (
                      <tr key={idx} className="border-b">
                        <td className="p-2">{item.desc}</td>
                        <td className="p-2">{item.hsn}</td>
                        <td className="text-right p-2">{item.qty}</td>
                        <td className="text-right p-2">₹{item.rate}</td>
                        <td className="text-right p-2">{item.taxRate}%</td>
                        <td className="text-right p-2">₹{(item.qty * item.rate).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="border-t pt-3">
                <div className="flex justify-between mb-2">
                  <span>Subtotal:</span>
                  <span className="font-semibold">₹{previewInvoice.subtotal?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Tax:</span>
                  <span className="font-semibold">₹{previewInvoice.taxAmount?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span>₹{previewInvoice.totalAmount?.toFixed(2)}</span>
                </div>
              </div>

              <Button 
                onClick={() => handleDownloadInvoice(previewInvoice)} 
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
