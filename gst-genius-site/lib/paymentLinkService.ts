// Payment Link Service - Razorpay Integration for Invoice Payments

interface RazorpayConfig {
  keyId: string;
  keySecret: string;
}

const config: RazorpayConfig = {
  keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
  keySecret: process.env.RAZORPAY_KEY_SECRET || '',
};

export interface PaymentLinkData {
  amount: number; // in paise
  currency: string;
  description: string;
  customer: {
    name: string;
    email?: string;
    contact?: string;
  };
  notify: {
    sms: boolean;
    email: boolean;
    whatsapp: boolean;
  };
  reminder_enable: boolean;
  notes: {
    invoiceId: string;
    invoiceNumber: string;
    userId: string;
  };
  callback_url?: string;
  callback_method?: 'get';
}

export interface PaymentLink {
  id: string;
  short_url: string;
  amount: number;
  status: 'created' | 'partially_paid' | 'paid' | 'cancelled' | 'expired';
  invoiceId: string;
  createdAt: Date;
}

// Create payment link for invoice
export async function createPaymentLink(linkData: PaymentLinkData): Promise<PaymentLink | null> {
  try {
    const url = 'https://api.razorpay.com/v1/payment_links';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: linkData.amount,
        currency: linkData.currency,
        description: linkData.description,
        customer: linkData.customer,
        notify: linkData.notify,
        reminder_enable: linkData.reminder_enable,
        notes: linkData.notes,
        callback_url: linkData.callback_url,
        callback_method: linkData.callback_method,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Razorpay API error:', error);
      return null;
    }

    const result = await response.json();

    return {
      id: result.id,
      short_url: result.short_url,
      amount: result.amount,
      status: result.status,
      invoiceId: linkData.notes.invoiceId,
      createdAt: new Date(result.created_at * 1000),
    };

  } catch (error) {
    console.error('❌ Error creating payment link:', error);
    return null;
  }
}

// Get payment link status
export async function getPaymentLinkStatus(linkId: string): Promise<any> {
  try {
    const url = `https://api.razorpay.com/v1/payment_links/${linkId}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Razorpay API error:', error);
      return null;
    }

    return await response.json();

  } catch (error) {
    console.error('❌ Error getting payment link status:', error);
    return null;
  }
}

// Cancel payment link
export async function cancelPaymentLink(linkId: string): Promise<boolean> {
  try {
    const url = `https://api.razorpay.com/v1/payment_links/${linkId}/cancel`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Razorpay API error:', error);
      return false;
    }

    return true;

  } catch (error) {
    console.error('❌ Error cancelling payment link:', error);
    return false;
  }
}

// Send payment reminder
export async function sendPaymentReminder(linkId: string, medium: 'sms' | 'email'): Promise<boolean> {
  try {
    const url = `https://api.razorpay.com/v1/payment_links/${linkId}/notify_by/${medium}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Razorpay API error:', error);
      return false;
    }

    return true;

  } catch (error) {
    console.error('❌ Error sending payment reminder:', error);
    return false;
  }
}

// Helper: Create payment link for invoice
export async function createInvoicePaymentLink(
  invoiceId: string,
  invoiceNumber: string,
  userId: string,
  amount: number,
  customerName: string,
  customerEmail?: string,
  customerPhone?: string
): Promise<PaymentLink | null> {
  return createPaymentLink({
    amount: Math.round(amount * 100), // Convert to paise
    currency: 'INR',
    description: `Payment for Invoice ${invoiceNumber}`,
    customer: {
      name: customerName,
      email: customerEmail,
      contact: customerPhone,
    },
    notify: {
      sms: !!customerPhone,
      email: !!customerEmail,
      whatsapp: !!customerPhone,
    },
    reminder_enable: true,
    notes: {
      invoiceId,
      invoiceNumber,
      userId,
    },
    callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success`,
    callback_method: 'get',
  });
}

// Helper: Verify payment signature (for webhook)
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const crypto = require('crypto');
  
  const generated_signature = crypto
    .createHmac('sha256', config.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generated_signature === signature;
}

export default {
  createPaymentLink,
  getPaymentLinkStatus,
  cancelPaymentLink,
  sendPaymentReminder,
  createInvoicePaymentLink,
  verifyPaymentSignature,
};
