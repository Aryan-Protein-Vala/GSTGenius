// src/views/EwayBillForm.jsx
import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';

const EwayBillForm = ({ setView, invoice, onSave }) => {
  const [formData, setFormData] = useState(invoice);

  useEffect(() => {
    // Ensure form data updates if the invoice prop changes
    setFormData(invoice);
  }, [invoice]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(formData); // Save the *entire* invoice object, now with eway details
  };

  if (!formData) return null; // Handle case where invoice isn't found

  return (
    <AnimatedPage>
      <div className="p-6 overflow-x-hidden max-w-full">
      {/* Header with Back Button */}
      <div className="flex items-center mb-6">
        <Button variant="outline" onClick={() => setView('dashboard')}>
          &larr; Back
        </Button>
        <h2 className="text-2xl font-bold ml-4 text-gray-900">E-way Bill</h2>
      </div>
      
      <p className="text-gray-500 mb-4">
        For Invoice <span className="font-bold text-blue-600">#{formData.invoiceNumber}</span>
      </p>

      {/* Form Content */}
      <div className="space-y-6">
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Transport Details</h3>
          <div className="space-y-3">
            <Input
              name="transporterName"
              placeholder="Transporter Name"
              value={formData.transporterName || ''}
              onChange={handleChange}
            />
            <Input
              name="transporterId"
              placeholder="Transporter ID (GSTIN)"
              value={formData.transporterId || ''}
              onChange={handleChange}
            />
            <Input
              name="vehicleNumber"
              placeholder="Vehicle Number (e.g., MH01AB1234)"
              value={formData.vehicleNumber || ''}
              onChange={handleChange}
            />
            <Input
              name="distance"
              type="number"
              placeholder="Approx. Distance (in KM)"
              value={formData.distance || ''}
              onChange={handleChange}
            />
          </div>
        </Card>
        
        {/* We can show a read-only summary of the invoice here */}
        <Card>
           <h3 className="text-lg font-semibold mb-2 text-gray-900">Invoice Summary</h3>
           <p className="text-gray-500">Customer: {formData.customerName}</p>
           <p className="text-gray-500">Items: {formData.items.length}</p>
           <p className="text-gray-500 font-bold mt-2">
             Total: ₹{formData.items.reduce((acc, item) => acc + (item.qty * item.rate), 0).toFixed(2)}
           </p>
        </Card>

        {/* Action Button */}
        <Button className="w-full" onClick={handleSave}>
          Save E-way Bill Data
        </Button>
      </div>
      </div>
    </AnimatedPage>
  );
};

export default EwayBillForm;
