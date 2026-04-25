'use client';

// src/views/Settings.jsx
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Upload, X } from 'lucide-react';

interface SettingsProps {
  setView: (view: string) => void;
  currentSettings: any;
  onSave: (settings: any) => void;
}

const Settings = ({ setView, currentSettings, onSave }: SettingsProps) => {
  const [formData, setFormData] = useState(currentSettings);
  const [uploading, setUploading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert('File size should be less than 2MB');
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    setUploading(true);
    try {
      // Convert to base64
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setFormData((prev: any) => ({ ...prev, [fieldName]: base64String }));
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Failed to upload file');
      setUploading(false);
    }
  };

  const removeFile = (fieldName: string) => {
    setFormData((prev: any) => ({ ...prev, [fieldName]: '' }));
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className="min-h-screen">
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
            <CardTitle>Company Details</CardTitle>
            <CardDescription>
              This information will appear on all your invoices.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Company Name</Label>
                <Input
                  name="billerName"
                  placeholder="Your Company Name"
                  value={formData.billerName || ''}
                  onChange={handleChange}
                />
              </div>
              <div>
                <Label>GSTIN Number</Label>
                <Input
                  name="billerGstin"
                  placeholder="22AAAAA0000A1Z5"
                  value={formData.billerGstin || ''}
                  onChange={handleChange}
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  name="billerAddress"
                  placeholder="Full Company Address"
                  value={formData.billerAddress || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Phone Number</Label>
                  <Input
                    name="billerPhone"
                    placeholder="+91 98765 43210"
                    value={formData.billerPhone || ''}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    name="billerState"
                    placeholder="Maharashtra"
                    value={formData.billerState || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bank Details */}
        <Card>
          <CardHeader>
            <CardTitle>Bank Details</CardTitle>
            <CardDescription>
              Add your bank account information for payment references.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Account Name</Label>
                <Input
                  name="bankAccountName"
                  placeholder="Account Holder Name"
                  value={formData.bankAccountName || ''}
                  onChange={handleChange}
                />
              </div>
              <div>
                <Label>Account Number</Label>
                <Input
                  name="bankAccountNumber"
                  placeholder="1234567890"
                  value={formData.bankAccountNumber || ''}
                  onChange={handleChange}
                />
              </div>
              <div>
                <Label>IFSC Code</Label>
                <Input
                  name="bankIFSC"
                  placeholder="SBIN0001234"
                  value={formData.bankIFSC || ''}
                  onChange={handleChange}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Logo Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Company Logo</CardTitle>
            <CardDescription>
              Upload your company logo (max 2MB, PNG/JPG)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {formData.companyLogo ? (
                <div className="relative inline-block">
                  <img 
                    src={formData.companyLogo} 
                    alt="Company Logo" 
                    className="h-24 w-auto border rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile('companyLogo')}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    aria-label="Remove company logo"
                    title="Remove logo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'companyLogo')}
                    className="hidden"
                    id="logo-upload"
                    disabled={uploading}
                  />
                  <label htmlFor="logo-upload" className="cursor-pointer">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600">
                      {uploading ? 'Uploading...' : 'Click to upload logo'}
                    </p>
                  </label>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Digital Signature Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Digital Signature</CardTitle>
            <CardDescription>
              Upload your digital signature (max 2MB, PNG with transparent background recommended)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {formData.digitalSignature ? (
                <div className="relative inline-block">
                  <img 
                    src={formData.digitalSignature} 
                    alt="Digital Signature" 
                    className="h-16 w-auto border rounded-lg bg-gray-50"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile('digitalSignature')}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    aria-label="Remove digital signature"
                    title="Remove signature"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'digitalSignature')}
                    className="hidden"
                    id="signature-upload"
                    disabled={uploading}
                  />
                  <label htmlFor="signature-upload" className="cursor-pointer">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600">
                      {uploading ? 'Uploading...' : 'Click to upload signature'}
                    </p>
                  </label>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button className="w-full" onClick={handleSave} disabled={uploading}>
          {uploading ? 'Uploading...' : 'Save Settings'}
        </Button>
      </div>
      </div>
    </div>
  );
};

export default Settings;
