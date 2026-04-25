// Email Service for Invoice Reminders
// Uses Resend (modern, affordable email API - better than SendGrid for India)

import { Resend } from 'resend';

// Lazy initialize Resend only when sending emails
let resend: Resend | null = null;

function getResendClient() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY || '';
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is not configured');
    }
    resend = new Resend(apiKey);
  }
  return resend;
}

// Email Templates
export const EMAIL_TEMPLATES = {
  INVOICE_SENT: 'invoice-sent',
  PAYMENT_REMINDER_3_DAYS: 'payment-reminder-3-days',
  PAYMENT_REMINDER_DUE_TODAY: 'payment-reminder-due-today',
  PAYMENT_OVERDUE: 'payment-overdue',
  PAYMENT_RECEIVED: 'payment-received',
};

interface InvoiceEmailData {
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  billerName: string;
  billerEmail: string;
  amount: number;
  dueDate: string;
  invoiceUrl?: string;
  pdfUrl?: string;
}

// Send invoice to customer
export async function sendInvoiceEmail(data: InvoiceEmailData) {
  try {
    const result = await getResendClient().emails.send({
      from: `${data.billerName} <invoices@gstgenius.in>`,
      to: data.customerEmail,
      subject: `Invoice ${data.invoiceNumber} from ${data.billerName}`,
      html: generateInvoiceEmailHTML(data),
      attachments: data.pdfUrl ? [
        {
          filename: `Invoice-${data.invoiceNumber}.pdf`,
          path: data.pdfUrl,
        }
      ] : undefined,
    });

    console.log('✅ Invoice email sent:', result.data?.id);
    return { success: true, emailId: result.data?.id };
  } catch (error) {
    console.error('❌ Error sending invoice email:', error);
    return { success: false, error };
  }
}

// Send payment reminder (3 days before due)
export async function sendPaymentReminder3Days(data: InvoiceEmailData) {
  try {
    const result = await getResendClient().emails.send({
      from: `${data.billerName} <reminders@gstgenius.in>`,
      to: data.customerEmail,
      subject: `Reminder: Invoice ${data.invoiceNumber} due in 3 days`,
      html: generateReminderEmailHTML(data, '3 days'),
    });

    console.log('✅ 3-day reminder sent:', result.data?.id);
    return { success: true, emailId: result.data?.id };
  } catch (error) {
    console.error('❌ Error sending 3-day reminder:', error);
    return { success: false, error };
  }
}

// Send payment reminder (due today)
export async function sendPaymentReminderDueToday(data: InvoiceEmailData) {
  try {
    const result = await getResendClient().emails.send({
      from: `${data.billerName} <reminders@gstgenius.in>`,
      to: data.customerEmail,
      subject: `Payment Due Today: Invoice ${data.invoiceNumber}`,
      html: generateReminderEmailHTML(data, 'today'),
    });

    console.log('✅ Due today reminder sent:', result.data?.id);
    return { success: true, emailId: result.data?.id };
  } catch (error) {
    console.error('❌ Error sending due today reminder:', error);
    return { success: false, error };
  }
}

// Send overdue payment reminder
export async function sendOverduePaymentReminder(data: InvoiceEmailData, daysOverdue: number) {
  try {
    const result = await getResendClient().emails.send({
      from: `${data.billerName} <reminders@gstgenius.in>`,
      to: data.customerEmail,
      subject: `OVERDUE: Invoice ${data.invoiceNumber} - ${daysOverdue} days past due`,
      html: generateOverdueEmailHTML(data, daysOverdue),
    });

    console.log('✅ Overdue reminder sent:', result.data?.id);
    return { success: true, emailId: result.data?.id };
  } catch (error) {
    console.error('❌ Error sending overdue reminder:', error);
    return { success: false, error };
  }
}

// Send payment confirmation
export async function sendPaymentConfirmation(data: InvoiceEmailData) {
  try {
    const result = await getResendClient().emails.send({
      from: `${data.billerName} <invoices@gstgenius.in>`,
      to: data.customerEmail,
      subject: `Payment Received: Invoice ${data.invoiceNumber}`,
      html: generatePaymentConfirmationHTML(data),
    });

    console.log('✅ Payment confirmation sent:', result.data?.id);
    return { success: true, emailId: result.data?.id };
  } catch (error) {
    console.error('❌ Error sending payment confirmation:', error);
    return { success: false, error };
  }
}

// HTML Templates
function generateInvoiceEmailHTML(data: InvoiceEmailData): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Invoice ${data.invoiceNumber}</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">New Invoice</h1>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; margin-bottom: 20px;">
          Dear ${data.customerName},
        </p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          Thank you for your business! Please find your invoice details below:
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Invoice Number:</td>
              <td style="padding: 10px 0; text-align: right;">${data.invoiceNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Amount:</td>
              <td style="padding: 10px 0; text-align: right; font-size: 20px; color: #667eea; font-weight: bold;">₹${data.amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Due Date:</td>
              <td style="padding: 10px 0; text-align: right;">${new Date(data.dueDate).toLocaleDateString('en-IN')}</td>
            </tr>
          </table>
        </div>
        
        ${data.invoiceUrl ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.invoiceUrl}" style="display: inline-block; background: #667eea; color: white; padding: 14px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
              View Invoice Online
            </a>
          </div>
        ` : ''}
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
          If you have any questions, please don't hesitate to contact us.
        </p>
        
        <p style="font-size: 14px; margin-top: 20px;">
          Best regards,<br>
          <strong>${data.billerName}</strong><br>
          ${data.billerEmail}
        </p>
      </div>
      
      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>Powered by <a href="https://gstgenius.in" style="color: #667eea; text-decoration: none;">GST Genius</a></p>
        <p>Making GST Simple for India's Businesses</p>
      </div>
    </body>
    </html>
  `;
}

function generateReminderEmailHTML(data: InvoiceEmailData, timing: string): string {
  const urgency = timing === 'today' ? 'high' : 'medium';
  const urgencyColor = timing === 'today' ? '#f59e0b' : '#667eea';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Payment Reminder</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: ${urgencyColor}; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">
          ${timing === 'today' ? '⏰ Payment Due Today' : '📅 Payment Reminder'}
        </h1>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; margin-bottom: 20px;">
          Dear ${data.customerName},
        </p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          This is a friendly reminder that your invoice payment is due ${timing === 'today' ? '<strong>today</strong>' : 'in <strong>3 days</strong>'}.
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${urgencyColor};">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Invoice Number:</td>
              <td style="padding: 10px 0; text-align: right;">${data.invoiceNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Amount Due:</td>
              <td style="padding: 10px 0; text-align: right; font-size: 24px; color: ${urgencyColor}; font-weight: bold;">₹${data.amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Due Date:</td>
              <td style="padding: 10px 0; text-align: right;">${new Date(data.dueDate).toLocaleDateString('en-IN')}</td>
            </tr>
          </table>
        </div>
        
        ${data.invoiceUrl ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.invoiceUrl}" style="display: inline-block; background: ${urgencyColor}; color: white; padding: 14px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
              View Invoice & Make Payment
            </a>
          </div>
        ` : ''}
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
          If you've already made the payment, please disregard this reminder. If you have any questions or need assistance, feel free to reach out.
        </p>
        
        <p style="font-size: 14px; margin-top: 20px;">
          Thank you,<br>
          <strong>${data.billerName}</strong><br>
          ${data.billerEmail}
        </p>
      </div>
      
      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>Powered by <a href="https://gstgenius.in" style="color: #667eea; text-decoration: none;">GST Genius</a></p>
      </div>
    </body>
    </html>
  `;
}

function generateOverdueEmailHTML(data: InvoiceEmailData, daysOverdue: number): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Overdue Payment Notice</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #ef4444; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">
          ⚠️ Payment Overdue
        </h1>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; margin-bottom: 20px;">
          Dear ${data.customerName},
        </p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          This invoice is now <strong>${daysOverdue} days overdue</strong>. We kindly request immediate payment to avoid any disruption to our services.
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Invoice Number:</td>
              <td style="padding: 10px 0; text-align: right;">${data.invoiceNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Amount Due:</td>
              <td style="padding: 10px 0; text-align: right; font-size: 24px; color: #ef4444; font-weight: bold;">₹${data.amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Original Due Date:</td>
              <td style="padding: 10px 0; text-align: right;">${new Date(data.dueDate).toLocaleDateString('en-IN')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold; color: #ef4444;">Days Overdue:</td>
              <td style="padding: 10px 0; text-align: right; color: #ef4444; font-weight: bold;">${daysOverdue} days</td>
            </tr>
          </table>
        </div>
        
        ${data.invoiceUrl ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.invoiceUrl}" style="display: inline-block; background: #ef4444; color: white; padding: 14px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
              Pay Now
            </a>
          </div>
        ` : ''}
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
          If you're experiencing difficulties with payment, please contact us immediately to discuss payment arrangements.
        </p>
        
        <p style="font-size: 14px; margin-top: 20px;">
          Regards,<br>
          <strong>${data.billerName}</strong><br>
          ${data.billerEmail}
        </p>
      </div>
      
      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>Powered by <a href="https://gstgenius.in" style="color: #667eea; text-decoration: none;">GST Genius</a></p>
      </div>
    </body>
    </html>
  `;
}

function generatePaymentConfirmationHTML(data: InvoiceEmailData): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Payment Received</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">
          ✅ Payment Received
        </h1>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; margin-bottom: 20px;">
          Dear ${data.customerName},
        </p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          Thank you! We've received your payment for invoice <strong>${data.invoiceNumber}</strong>.
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Invoice Number:</td>
              <td style="padding: 10px 0; text-align: right;">${data.invoiceNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Amount Paid:</td>
              <td style="padding: 10px 0; text-align: right; font-size: 24px; color: #10b981; font-weight: bold;">₹${data.amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; font-weight: bold;">Status:</td>
              <td style="padding: 10px 0; text-align: right; color: #10b981; font-weight: bold;">PAID ✓</td>
            </tr>
          </table>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
          We appreciate your prompt payment and look forward to continuing to serve you.
        </p>
        
        <p style="font-size: 14px; margin-top: 20px;">
          Best regards,<br>
          <strong>${data.billerName}</strong><br>
          ${data.billerEmail}
        </p>
      </div>
      
      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>Powered by <a href="https://gstgenius.in" style="color: #667eea; text-decoration: none;">GST Genius</a></p>
      </div>
    </body>
    </html>
  `;
}

export default {
  sendInvoiceEmail,
  sendPaymentReminder3Days,
  sendPaymentReminderDueToday,
  sendOverduePaymentReminder,
  sendPaymentConfirmation,
};
