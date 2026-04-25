'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/lib/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { MessageSquare, CheckCircle, Send, Settings } from 'lucide-react';

interface WhatsAppConfigProps {
  user: any;
  setView: (view: string) => void;
}

export default function WhatsAppConfig({ user, setView }: WhatsAppConfigProps) {
  const [config, setConfig] = useState({
    enabled: false,
    twilioConfigured: false,
    defaultMessage: 'Hi {customerName}, your invoice {invoiceNumber} for ₹{amount} is ready. Please find it here: {invoiceLink}',
    reminderMessage: 'Reminder: Invoice {invoiceNumber} for ₹{amount} is due on {dueDate}. Please make payment at your earliest convenience.',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    loadConfig();
  }, [user]);

  async function loadConfig() {
    if (!user) return;
    
    try {
      const configRef = doc(db, `users/${user.uid}/settings/whatsapp`);
      const configSnap = await getDoc(configRef);
      
      if (configSnap.exists()) {
        setConfig({ ...config, ...configSnap.data() });
      }
    } catch (error) {
      console.error('Error loading WhatsApp config:', error);
    } finally {
      setLoading(false);
    }
  }

  async function saveConfig() {
    setSaving(true);
    
    try {
      const configRef = doc(db, `users/${user.uid}/settings/whatsapp`);
      await setDoc(configRef, config, { merge: true });
      alert('WhatsApp settings saved successfully!');
    } catch (error) {
      console.error('Error saving config:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function sendTestMessage() {
    if (!testPhone) {
      alert('Please enter a phone number');
      return;
    }

    // Simulate sending (in production, call Cloud Function)
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
    
    alert(`Test message sent to ${testPhone}!\n\nIn production, this will use Twilio API.`);
  }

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
            <MessageSquare className="w-8 h-8" />
            WhatsApp Integration
          </h2>
          <p className="text-gray-600 mt-1">
            Configure WhatsApp messaging for invoices and reminders
          </p>
        </div>
        
        <Button onClick={saveConfig} disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {/* Status Card */}
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${config.twilioConfigured ? 'bg-green-100' : 'bg-orange-100'}`}>
            {config.twilioConfigured ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <Settings className="w-6 h-6 text-orange-600" />
            )}
          </div>
          
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-2">
              {config.twilioConfigured ? 'WhatsApp Connected' : 'Setup Required'}
            </h3>
            {config.twilioConfigured ? (
              <p className="text-gray-600">
                Your WhatsApp integration is active and ready to send messages.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-gray-600">
                  To enable WhatsApp messaging, you need to configure Twilio credentials.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
                  <p className="font-medium text-blue-900 mb-2">Setup Instructions:</p>
                  <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                    <li>Sign up at <a href="https://www.twilio.com" target="_blank" rel="noopener noreferrer" className="underline">twilio.com</a></li>
                    <li>Get your Account SID & Auth Token</li>
                    <li>Set up WhatsApp Sandbox</li>
                    <li>Contact support to configure your account</li>
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Message Templates */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Message Templates</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Invoice Sent Message</label>
            <Textarea
              value={config.defaultMessage}
              onChange={(e) => setConfig({...config, defaultMessage: e.target.value})}
              rows={3}
              className="font-mono text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">
              Variables: {'{customerName}'}, {'{invoiceNumber}'}, {'{amount}'}, {'{invoiceLink}'}
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Payment Reminder Message</label>
            <Textarea
              value={config.reminderMessage}
              onChange={(e) => setConfig({...config, reminderMessage: e.target.value})}
              rows={3}
              className="font-mono text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">
              Variables: {'{customerName}'}, {'{invoiceNumber}'}, {'{amount}'}, {'{dueDate}'}
            </p>
          </div>
        </div>
      </Card>

      {/* Test Message */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Send Test Message</h3>
        
        <div className="flex gap-2">
          <Input
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="flex-1"
          />
          <Button onClick={sendTestMessage} disabled={!testPhone || testSent}>
            <Send className="w-4 h-4 mr-2" />
            {testSent ? 'Sent!' : 'Send Test'}
          </Button>
        </div>
        
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <p className="text-sm font-medium mb-2">Preview:</p>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">
            {config.defaultMessage
              .replace('{customerName}', 'John Doe')
              .replace('{invoiceNumber}', 'INV-001')
              .replace('{amount}', '10,000')
              .replace('{invoiceLink}', 'https://example.com/invoice')}
          </p>
        </div>
      </Card>

      {/* Features */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Features</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium">Instant Invoice Delivery</p>
              <p className="text-sm text-gray-600">Send invoices directly via WhatsApp</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium">Automated Reminders</p>
              <p className="text-sm text-gray-600">Schedule payment reminders</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium">Custom Templates</p>
              <p className="text-sm text-gray-600">Personalize your messages</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium">Delivery Tracking</p>
              <p className="text-sm text-gray-600">Know when messages are sent</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">0</div>
          <div className="text-sm text-gray-600">Messages Sent</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">0</div>
          <div className="text-sm text-gray-600">This Month</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">0</div>
          <div className="text-sm text-gray-600">Delivered</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">0%</div>
          <div className="text-sm text-gray-600">Success Rate</div>
        </Card>
      </div>

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Pro Tip
        </h3>
        <p className="text-sm text-gray-700">
          WhatsApp messages have a 98% open rate compared to 20% for emails. Use WhatsApp for time-sensitive reminders and instant invoice delivery.
        </p>
      </Card>
    </div>
  );
}
