// src/views/Settings.jsx
import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';

const Settings = ({ setView, currentSettings, onSave }) => {
  const [formData, setFormData] = useState(currentSettings);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <AnimatedPage>
      <div className="p-6 overflow-x-hidden max-w-full">
      {/* Header with Back Button */}
      <div className="flex items-center mb-6">
        <Button variant="outline" onClick={() => setView('dashboard')}>
          &larr; Back
        </Button>
        <h2 className="text-2xl font-bold ml-4 text-gray-900">Settings</h2>
      </div>

      {/* Form Content */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>My Company Details</CardTitle>
            <CardDescription>
              This information will appear on all your invoices.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Input
                name="billerName"
                placeholder="Your Company Name"
                value={formData.billerName}
                onChange={handleChange}
              />
              <Input
                name="billerGstin"
                placeholder="Your GSTIN"
                value={formData.billerGstin}
                onChange={handleChange}
              />
              <Input
                name="billerAddress"
                placeholder="Your Company Address"
                value={formData.billerAddress}
                onChange={handleChange}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button className="w-full" onClick={handleSave}>
          Save Settings
        </Button>
      </div>
      </div>
    </AnimatedPage>
  );
};

export default Settings;
