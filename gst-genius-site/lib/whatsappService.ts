// WhatsApp Business API Integration
// Using Twilio WhatsApp Business API

interface WhatsAppConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string; // Format: whatsapp:+14155238886
}

// Initialize with environment variables
const config: WhatsAppConfig = {
  accountSid: process.env.TWILIO_ACCOUNT_SID || '',
  authToken: process.env.TWILIO_AUTH_TOKEN || '',
  fromNumber: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886',
};

interface WhatsAppMessage {
  to: string; // Format: whatsapp:+919876543210
  body: string;
  mediaUrl?: string;
}

// Send WhatsApp message via Twilio
export async function sendWhatsAppMessage(message: WhatsAppMessage): Promise<boolean> {
  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`;
    
    const formData = new URLSearchParams();
    formData.append('From', config.fromNumber);
    formData.append('To', message.to);
    formData.append('Body', message.body);
    
    if (message.mediaUrl) {
      formData.append('MediaUrl', message.mediaUrl);
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${config.accountSid}:${config.authToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('WhatsApp API error:', error);
      return false;
    }

    const result = await response.json();
    console.log('✅ WhatsApp message sent:', result.sid);
    return true;

  } catch (error) {
    console.error('❌ Error sending WhatsApp message:', error);
    return false;
  }
}

// Format phone number for WhatsApp
export function formatWhatsAppNumber(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  
  // Add country code if not present (assuming India +91)
  const withCountryCode = digits.startsWith('91') ? digits : `91${digits}`;
  
  return `whatsapp:+${withCountryCode}`;
}

// Send invoice via WhatsApp
export async function sendInvoiceWhatsApp(
  customerPhone: string,
  invoiceNumber: string,
  amount: number,
  dueDate: string,
  pdfUrl?: string
): Promise<boolean> {
  const message = `
🧾 *New Invoice from GST Genius*

Invoice: ${invoiceNumber}
Amount: ₹${amount.toLocaleString('en-IN')}
Due Date: ${new Date(dueDate).toLocaleDateString('en-IN')}

${pdfUrl ? `View Invoice: ${pdfUrl}` : 'Please contact us for the invoice.'}

Thank you for your business!
  `.trim();

  return sendWhatsAppMessage({
    to: formatWhatsAppNumber(customerPhone),
    body: message,
    mediaUrl: pdfUrl,
  });
}

// Send payment reminder via WhatsApp
export async function sendPaymentReminderWhatsApp(
  customerPhone: string,
  customerName: string,
  invoiceNumber: string,
  amount: number,
  daysUntilDue: number
): Promise<boolean> {
  let message = '';
  
  if (daysUntilDue > 0) {
    message = `
👋 Hi ${customerName},

This is a friendly reminder that your payment is due in *${daysUntilDue} days*.

Invoice: ${invoiceNumber}
Amount: ₹${amount.toLocaleString('en-IN')}

Please arrange for payment at your earliest convenience.

Thank you! 🙏
    `.trim();
  } else if (daysUntilDue === 0) {
    message = `
⏰ Hi ${customerName},

Your payment is due *today*.

Invoice: ${invoiceNumber}
Amount: ₹${amount.toLocaleString('en-IN')}

Please make the payment to avoid any late fees.

Thank you! 🙏
    `.trim();
  } else {
    const daysOverdue = Math.abs(daysUntilDue);
    message = `
⚠️ Hi ${customerName},

Your payment is *${daysOverdue} days overdue*.

Invoice: ${invoiceNumber}
Amount: ₹${amount.toLocaleString('en-IN')}

Please make the payment immediately. If you're facing any issues, please contact us to discuss payment arrangements.

Thank you! 🙏
    `.trim();
  }

  return sendWhatsAppMessage({
    to: formatWhatsAppNumber(customerPhone),
    body: message,
  });
}

// Send payment confirmation via WhatsApp
export async function sendPaymentConfirmationWhatsApp(
  customerPhone: string,
  customerName: string,
  invoiceNumber: string,
  amount: number
): Promise<boolean> {
  const message = `
✅ *Payment Received!*

Hi ${customerName},

We've received your payment. Thank you!

Invoice: ${invoiceNumber}
Amount Paid: ₹${amount.toLocaleString('en-IN')}

We appreciate your business! 🙏
  `.trim();

  return sendWhatsAppMessage({
    to: formatWhatsAppNumber(customerPhone),
    body: message,
  });
}

// Send estimate/quotation via WhatsApp
export async function sendQuotationWhatsApp(
  customerPhone: string,
  customerName: string,
  quotationNumber: string,
  amount: number,
  validUntil: string,
  pdfUrl?: string
): Promise<boolean> {
  const message = `
📋 *New Quotation from GST Genius*

Hi ${customerName},

Quotation: ${quotationNumber}
Amount: ₹${amount.toLocaleString('en-IN')}
Valid Until: ${new Date(validUntil).toLocaleDateString('en-IN')}

${pdfUrl ? `View Quotation: ${pdfUrl}` : ''}

Please review and let us know if you have any questions.

Thank you! 🙏
  `.trim();

  return sendWhatsAppMessage({
    to: formatWhatsAppNumber(customerPhone),
    body: message,
    mediaUrl: pdfUrl,
  });
}

// Bulk send WhatsApp messages
export async function sendBulkWhatsApp(
  messages: WhatsAppMessage[]
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const message of messages) {
    const result = await sendWhatsAppMessage(message);
    if (result) {
      success++;
    } else {
      failed++;
    }
    
    // Add delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  return { success, failed };
}

export default {
  sendWhatsAppMessage,
  formatWhatsAppNumber,
  sendInvoiceWhatsApp,
  sendPaymentReminderWhatsApp,
  sendPaymentConfirmationWhatsApp,
  sendQuotationWhatsApp,
  sendBulkWhatsApp,
};
