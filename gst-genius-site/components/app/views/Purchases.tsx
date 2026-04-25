'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface PurchasesProps {
  setView: (view: string) => void;
  user: any;
}

const Purchases = ({ setView, user }: PurchasesProps) => {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [showAddPurchase, setShowAddPurchase] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [loading, setLoading] = useState(true);

  const [purchaseForm, setPurchaseForm] = useState({
    vendorId: '',
    vendorName: '',
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    items: [{ desc: '', qty: 1, rate: 0, taxRate: 18, hsn: '' }],
    totalAmount: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
  });

  const [vendorForm, setVendorForm] = useState({
    name: '',
    gstin: '',
    address: '',
    phone: '',
    email: '',
  });

  useEffect(() => {
    loadPurchases();
    loadVendors();
  }, [user]);

  const loadPurchases = async () => {
    if (!user) return;
    try {
      const purchasesSnap = await getDocs(collection(db, 'users', user.uid, 'purchases'));
      const purchasesList = purchasesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPurchases(purchasesList);
      setLoading(false);
    } catch (error) {
      console.error('Error loading purchases:', error);
      setLoading(false);
    }
  };

  const loadVendors = async () => {
    if (!user) return;
    try {
      const vendorsSnap = await getDocs(collection(db, 'users', user.uid, 'vendors'));
      const vendorsList = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setVendors(vendorsList);
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  };

  const savePurchase = async () => {
    if (!user) {
      toast('User not authenticated', '', 'error');
      return;
    }

    // Validation
    if (!purchaseForm.vendorName || !purchaseForm.invoiceNumber) {
      toast('Please fill in vendor and invoice number', '', 'error');
      return;
    }

    try {
      const docRef = await addDoc(collection(db, 'users', user.uid, 'purchases'), {
        ...purchaseForm,
        createdAt: new Date().toISOString(),
      });
      console.log('✅ Purchase saved with ID:', docRef.id);
      await loadPurchases();
      setShowAddPurchase(false);
      setPurchaseForm({
        vendorId: '',
        vendorName: '',
        invoiceNumber: '',
        invoiceDate: new Date().toISOString().split('T')[0],
        items: [{ desc: '', qty: 1, rate: 0, taxRate: 18, hsn: '' }],
        totalAmount: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
      });
      toast('Purchase saved!', 'ITC tracked successfully', 'success');
    } catch (error) {
      console.error('❌ Error saving purchase:', error);
      toast('Failed to save purchase', (error as any).message, 'error');
    }
  };

  const saveVendor = async () => {
    if (!user) {
      toast('User not authenticated', '', 'error');
      return;
    }

    // Validation
    if (!vendorForm.name.trim()) {
      toast('Please enter vendor name', '', 'error');
      return;
    }

    try {
      const docRef = await addDoc(collection(db, 'users', user.uid, 'vendors'), {
        ...vendorForm,
        createdAt: new Date().toISOString(),
      });
      console.log('✅ Vendor saved with ID:', docRef.id);
      await loadVendors();
      setShowAddVendor(false);
      setVendorForm({ name: '', gstin: '', address: '', phone: '', email: '' });
      toast('Vendor saved!', 'Ready to create purchases', 'success');
    } catch (error) {
      console.error('❌ Error saving vendor:', error);
      toast('Failed to save vendor', (error as any).message, 'error');
    }
  };

  const deletePurchase = async (id: string) => {
    if (!user || !window.confirm('Delete this purchase?')) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'purchases', id));
      loadPurchases();
    } catch (error) {
      console.error('Error deleting purchase:', error);
    }
  };

  const calculateITC = () => {
    return purchases.reduce((total, purchase) => {
      return total + (purchase.cgst || 0) + (purchase.sgst || 0) + (purchase.igst || 0);
    }, 0);
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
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
            <h2 className="text-2xl font-bold text-gray-900">Purchases & Expenses</h2>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAddVendor(true)}>
              + Add Vendor
            </Button>
            <Button onClick={() => setShowAddPurchase(true)}>
              + New Purchase
            </Button>
          </div>
        </div>

        {/* ITC Summary Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Input Tax Credit (ITC) Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Total Purchases</p>
                <p className="text-2xl font-bold text-blue-900">
                  ₹{purchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0).toFixed(2)}
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600 font-medium">Available ITC</p>
                <p className="text-2xl font-bold text-green-900">₹{calculateITC().toFixed(2)}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-purple-600 font-medium">Total Vendors</p>
                <p className="text-2xl font-bold text-purple-900">{vendors.length}</p>
              </div>
              <div className="bg-amber-50 p-4 rounded-lg">
                <p className="text-sm text-amber-600 font-medium">This Month</p>
                <p className="text-2xl font-bold text-amber-900">{purchases.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vendors List */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Vendors ({vendors.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {vendors.length === 0 ? (
              <p className="text-center py-4 text-gray-500">No vendors added yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {vendors.map((vendor) => (
                  <div key={vendor.id} className="border rounded-lg p-3 hover:border-purple-300 transition-colors">
                    <h4 className="font-semibold text-gray-900">{vendor.name}</h4>
                    {vendor.gstin && <p className="text-xs text-gray-500 mt-1">GSTIN: {vendor.gstin}</p>}
                    {vendor.phone && <p className="text-xs text-gray-600 mt-1">📞 {vendor.phone}</p>}
                    {vendor.email && <p className="text-xs text-gray-600">✉️ {vendor.email}</p>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Purchases List */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            {purchases.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No purchases recorded yet.</p>
                <Button className="mt-4" onClick={() => setShowAddPurchase(true)}>
                  Add Your First Purchase
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {purchases.map((purchase) => (
                  <div key={purchase.id} className="border rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-gray-900">{purchase.vendorName}</h4>
                        <p className="text-sm text-gray-500">Invoice #{purchase.invoiceNumber}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(purchase.invoiceDate).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-blue-600">
                          ₹{(purchase.totalAmount || 0).toFixed(2)}
                        </p>
                        <p className="text-xs text-green-600 mt-1">
                          ITC: ₹{((purchase.cgst || 0) + (purchase.sgst || 0) + (purchase.igst || 0)).toFixed(2)}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-2 text-red-600"
                          onClick={() => deletePurchase(purchase.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Purchase Modal */}
        {showAddPurchase && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>Add Purchase</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Select Vendor</label>
                  <select
                    value={purchaseForm.vendorId}
                    onChange={(e) => {
                      const vendor = vendors.find(v => v.id === e.target.value);
                      setPurchaseForm({
                        ...purchaseForm,
                        vendorId: e.target.value,
                        vendorName: vendor?.name || '',
                      });
                    }}
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select Vendor</option>
                    {vendors.map(vendor => (
                      <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium block mb-2">Invoice Number</label>
                    <Input
                      value={purchaseForm.invoiceNumber}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, invoiceNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-2">Invoice Date</label>
                    <Input
                      type="date"
                      value={purchaseForm.invoiceDate}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, invoiceDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium block mb-2">Total Amount</label>
                    <Input
                      type="number"
                      value={purchaseForm.totalAmount}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, totalAmount: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-2">CGST</label>
                    <Input
                      type="number"
                      value={purchaseForm.cgst}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, cgst: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-2">SGST</label>
                    <Input
                      type="number"
                      value={purchaseForm.sgst}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, sgst: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button onClick={savePurchase} className="flex-1">Save Purchase</Button>
                  <Button variant="outline" onClick={() => setShowAddPurchase(false)} className="flex-1">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Add Vendor Modal */}
        {showAddVendor && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Add Vendor</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Vendor Name</label>
                  <Input
                    value={vendorForm.name}
                    onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-2">GSTIN</label>
                  <Input
                    value={vendorForm.gstin}
                    onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-2">Address</label>
                  <Input
                    value={vendorForm.address}
                    onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium block mb-2">Phone</label>
                    <Input
                      value={vendorForm.phone}
                      onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-2">Email</label>
                    <Input
                      type="email"
                      value={vendorForm.email}
                      onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button onClick={saveVendor} className="flex-1">Save Vendor</Button>
                  <Button variant="outline" onClick={() => setShowAddVendor(false)} className="flex-1">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default Purchases;
