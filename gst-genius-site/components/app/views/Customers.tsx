'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface CustomersProps {
  setView: (view: string) => void;
  user: any;
}

const Customers = ({ setView, user }: CustomersProps) => {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<any[]>([]);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [customerForm, setCustomerForm] = useState({
    name: '',
    gstin: '',
    address: '',
    phone: '',
    email: '',
    billingAddress: '',
    shippingAddress: '',
  });

  useEffect(() => {
    loadCustomers();
  }, [user]);

  const loadCustomers = async () => {
    if (!user) return;
    try {
      const customersSnap = await getDocs(collection(db, 'users', user.uid, 'customers'));
      const customersList = customersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCustomers(customersList);
      setLoading(false);
    } catch (error) {
      console.error('Error loading customers:', error);
      setLoading(false);
    }
  };

  const saveCustomer = async () => {
    if (!user) {
      toast('User not authenticated', '', 'error');
      return;
    }

    if (!customerForm.name.trim()) {
      toast('Please enter customer name', '', 'error');
      return;
    }

    try {
      if (editingCustomer) {
        // Update existing customer
        await updateDoc(doc(db, 'users', user.uid, 'customers', editingCustomer.id), customerForm);
        console.log('✅ Customer updated:', editingCustomer.id);
        toast('Customer updated!', 'Changes saved successfully', 'success');
      } else {
        // Add new customer
        const docRef = await addDoc(collection(db, 'users', user.uid, 'customers'), {
          ...customerForm,
          createdAt: new Date().toISOString(),
        });
        console.log('✅ Customer saved with ID:', docRef.id);
        toast('Customer saved!', 'You can now use this customer in invoices', 'success');
      }
      
      await loadCustomers();
      resetForm();
    } catch (error) {
      console.error('❌ Error saving customer:', error);
      toast('Failed to save customer', (error as any).message, 'error');
    }
  };

  const deleteCustomer = async (id: string) => {
    if (!user || !window.confirm('Delete this customer?')) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'customers', id));
      loadCustomers();
      toast('Customer deleted', 'Customer removed from database', 'info');
    } catch (error) {
      console.error('Error deleting customer:', error);
      toast('Failed to delete customer', (error as any).message, 'error');
    }
  };

  const editCustomer = (customer: any) => {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name || '',
      gstin: customer.gstin || '',
      address: customer.address || '',
      phone: customer.phone || '',
      email: customer.email || '',
      billingAddress: customer.billingAddress || '',
      shippingAddress: customer.shippingAddress || '',
    });
    setShowAddCustomer(true);
  };

  const resetForm = () => {
    setShowAddCustomer(false);
    setEditingCustomer(null);
    setCustomerForm({
      name: '',
      gstin: '',
      address: '',
      phone: '',
      email: '',
      billingAddress: '',
      shippingAddress: '',
    });
  };

  if (loading) {
    return <div className="p-6">Loading customers...</div>;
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
            <h2 className="text-2xl font-bold text-gray-900">Customer Database</h2>
          </div>
          <Button onClick={() => setShowAddCustomer(true)}>
            + Add Customer
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">Total Customers</p>
                <p className="text-3xl font-bold text-purple-600">{customers.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">With GSTIN</p>
                <p className="text-3xl font-bold text-blue-600">
                  {customers.filter(c => c.gstin).length}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">With Email</p>
                <p className="text-3xl font-bold text-green-600">
                  {customers.filter(c => c.email).length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Customers List */}
        <Card>
          <CardHeader>
            <CardTitle>All Customers</CardTitle>
          </CardHeader>
          <CardContent>
            {customers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="mb-4">No customers saved yet.</p>
                <Button onClick={() => setShowAddCustomer(true)}>
                  Add Your First Customer
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    className="border rounded-lg p-4 hover:border-purple-300 transition-colors bg-white"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 text-lg">{customer.name}</h4>
                        {customer.gstin && (
                          <p className="text-xs text-gray-500 mt-1">GSTIN: {customer.gstin}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => editCustomer(customer)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteCustomer(customer.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      {customer.phone && (
                        <p className="text-gray-600">📞 {customer.phone}</p>
                      )}
                      {customer.email && (
                        <p className="text-gray-600">✉️ {customer.email}</p>
                      )}
                      {customer.address && (
                        <p className="text-gray-600 text-xs mt-2">📍 {customer.address}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Customer Modal */}
        {showAddCustomer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-sm font-medium block mb-2">Customer Name *</label>
                    <Input
                      value={customerForm.name}
                      onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                      placeholder="e.g., Acme Corporation"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium block mb-2">GSTIN</label>
                    <Input
                      value={customerForm.gstin}
                      onChange={(e) => setCustomerForm({ ...customerForm, gstin: e.target.value })}
                      placeholder="22AAAAA0000A1Z5"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium block mb-2">Phone</label>
                    <Input
                      value={customerForm.phone}
                      onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-sm font-medium block mb-2">Email</label>
                    <Input
                      type="email"
                      value={customerForm.email}
                      onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                      placeholder="contact@customer.com"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-sm font-medium block mb-2">Address</label>
                    <Input
                      value={customerForm.address}
                      onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                      placeholder="Street, City, State, PIN"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-sm font-medium block mb-2">Billing Address (Optional)</label>
                    <Input
                      value={customerForm.billingAddress}
                      onChange={(e) => setCustomerForm({ ...customerForm, billingAddress: e.target.value })}
                      placeholder="If different from above"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-sm font-medium block mb-2">Shipping Address (Optional)</label>
                    <Input
                      value={customerForm.shippingAddress}
                      onChange={(e) => setCustomerForm({ ...customerForm, shippingAddress: e.target.value })}
                      placeholder="If different from above"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button onClick={saveCustomer} className="flex-1">
                    {editingCustomer ? 'Update Customer' : 'Save Customer'}
                  </Button>
                  <Button variant="outline" onClick={resetForm} className="flex-1">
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

export default Customers;
