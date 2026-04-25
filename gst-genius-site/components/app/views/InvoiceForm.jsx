import { useState } from 'react';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';

const InvoiceForm = ({ setView, onSaveInvoice, settings }) => {
  const [formData, setFormData] = useState({
    billerName: settings.billerName || 'My Company',
    billerGstin: settings.billerGstin || '27ABCDE1234F1Z5',
    billerAddress: settings.billerAddress || '123 Main St, Mumbai',
    customerName: '',
    customerGstin: '',
    customerAddress: '',
    invoiceNumber: '001',
    invoiceDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD
    dueDate: '',
    items: [{ id: 1, desc: '', qty: 1, rate: 0, taxRate: 18 }],
    status: 'draft', // Other values: 'saved', 'paid'
  });

  // A generic handler to update our nested state
  const handleChange = (e, index) => {
    const { name, value, type } = e.target;

    if (index !== undefined) {
      // This is an item change
      const newItems = [...formData.items];
      let updatedValue = value;
      if (name === 'taxRate') {
        updatedValue = parseFloat(value) || 0;
      } else if (type === 'number') {
        updatedValue = parseFloat(value) || 0;
      }
      newItems[index] = { ...newItems[index], [name]: updatedValue };
      setFormData(prev => ({ ...prev, items: newItems }));
    } else {
      // This is a top-level form change (e.g., customerName)
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { id: Date.now(), desc: '', qty: 1, rate: 0, taxRate: 18 } // Use timestamp for unique key
      ]
    }));
  };

  const removeItem = (id) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  // --- NEW TAX CALCULATION LOGIC ---
  const calculateSubtotal = (item) => {
    return (item.qty * item.rate);
  };

  const billerStateCode = (settings.billerGstin || '').substring(0, 2);
  const customerStateCode = (formData.customerGstin || '').substring(0, 2);
  const isInterState = billerStateCode && customerStateCode && billerStateCode !== customerStateCode;

  const calculateTotals = () => {
    let subtotal = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    formData.items.forEach(item => {
      const taxableAmount = item.qty * item.rate;
      subtotal += taxableAmount;

      const taxRate = parseFloat(item.taxRate || 0) / 100;

      if (isInterState && customerStateCode) {
        igst += taxableAmount * taxRate;
      } else {
        cgst += taxableAmount * (taxRate / 2);
        sgst += taxableAmount * (taxRate / 2);
      }
    });

    const grandTotal = subtotal + cgst + sgst + igst;

    return {
      subtotal: subtotal.toFixed(2),
      cgst: cgst.toFixed(2),
      sgst: sgst.toFixed(2),
      igst: igst.toFixed(2),
      grandTotal: grandTotal.toFixed(2),
    };
  };

  const totals = calculateTotals();

  return (
    <AnimatedPage>
      <div className="p-6 overflow-x-hidden max-w-full">
      {/* Header with Back Button */}
      <div className="flex items-center mb-6">
        <Button variant="outline" onClick={() => setView('dashboard')}>
          &larr; Back
        </Button>
        <h2 className="text-2xl font-bold ml-4 text-gray-900">New Invoice</h2>
      </div>

      {/* Form Content */}
      <div className="space-y-6">
        {/* Customer Details Card */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              name="customerName"
              placeholder="Customer Name"
              value={formData.customerName}
              onChange={handleChange}
            />
            {/* --- REPLACED BROKEN COMPONENT --- */}
            <Input
              name="customerGstin"
              placeholder="Customer GSTIN (Optional)"
              value={formData.customerGstin}
              onChange={handleChange}
            />
            {/* --- END REPLACEMENT --- */}
            <Input
              name="customerAddress"
              placeholder="Customer Address"
              value={formData.customerAddress}
              onChange={handleChange}
            />
          </CardContent>
        </Card>

        {/* Invoice Details Card */}
        <Card>
          <CardHeader>
            <CardTitle>Invoice Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
            <Input
              name="invoiceNumber"
              placeholder="Invoice No."
              value={formData.invoiceNumber}
              onChange={handleChange}
            />
            <Input
              type="date"
              name="invoiceDate"
              placeholder="Invoice Date"
              value={formData.invoiceDate}
              onChange={handleChange}
            />
            {/* --- NEW DUE DATE FIELD (spans both columns) --- */}
            <div className="col-span-2">
              <label className="text-sm font-medium text-slate-600">Due Date</label>
              <Input
                type="date"
                name="dueDate"
                placeholder="Due Date"
                value={formData.dueDate || ''}
                onChange={handleChange}
                className="mt-1"
              />
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Biller Details (Collapsed by default - for later) */}
        {/* We'll add this later. For now, data is in state. */}

        {/* Dynamic Item List Card */}
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.items.map((item, index) => (
              <div key={item.id} className="border border-slate-200 rounded-lg p-3 space-y-2">
                {/* Item Header */}
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-slate-600">Item #{index + 1}</span>
                  {formData.items.length > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)} className="h-6 w-6 p-0">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-red-500"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </Button>
                  )}
                </div>
                
                {/* Description - Full Width */}
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Description</label>
                  <Input name="desc" placeholder="Item Description" value={item.desc} onChange={(e) => handleChange(e, index)} />
                </div>
                
                {/* Two Column Layout for Qty & Rate */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">Quantity</label>
                    <Input name="qty" type="number" placeholder="Qty" value={item.qty} onChange={(e) => handleChange(e, index)} />
                  </div>
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">Rate (₹)</label>
                    <Input name="rate" type="number" placeholder="Rate" value={item.rate} onChange={(e) => handleChange(e, index)} />
                  </div>
                </div>
                
                {/* Two Column Layout for Tax & Amount */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">Tax %</label>
                    <select
                      name="taxRate"
                      value={item.taxRate}
                      onChange={(e) => handleChange(e, index)}
                      className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">Amount</label>
                    <div className="h-9 flex items-center justify-end px-3 bg-slate-50 rounded-md border border-slate-200">
                      <span className="text-sm font-semibold text-slate-700">
                        ₹{calculateSubtotal(item).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Add Item Button */}
            <Button 
              variant="outline" 
              className="w-full mt-4"
              onClick={addItem}
            >
              + Add Item
            </Button>

            {/* --- NEW Totals Section --- */}
            <div className="mt-6 pt-4 border-t border-slate-200">
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{totals.subtotal}</span>
                </div>

                {!isInterState ? (
                  <>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>CGST</span>
                      <span>₹{totals.cgst}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>SGST</span>
                      <span>₹{totals.sgst}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>IGST</span>
                    <span>₹{totals.igst}</span>
                  </div>
                )}

                <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200 mt-2">
                  <span>Total</span>
                  <span>₹{totals.grandTotal}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Buttons - Outside Items Card for Better Visibility */}
        <div className="flex space-x-3 mt-6">
          <Button 
            variant="outline"
            className="flex-1 text-base font-semibold h-12"
            onClick={() => {
              onSaveInvoice(formData);
            }}
          >
            💾 Save as Draft
          </Button>
          <Button 
            variant="default"
            className="flex-1 text-base font-semibold h-12"
            onClick={() => {
              onSaveInvoice({ ...formData, status: 'saved' });
            }}
          >
            ✅ Finalize & Save
          </Button>
        </div>
      </div>
      </div>
    </AnimatedPage>
  );
};

export default InvoiceForm;
