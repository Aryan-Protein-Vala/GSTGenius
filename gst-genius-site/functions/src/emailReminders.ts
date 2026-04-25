// Cloud Function for Automated Email Reminders
// Runs daily to check invoices and send reminders

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { Resend } from 'resend';

// Lazy initialize Resend
let resend: Resend | null = null;
function getResendClient() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY || '';
    if (!apiKey) {
      console.warn('⚠️ RESEND_API_KEY not configured - email reminders will be skipped');
      throw new Error('RESEND_API_KEY is not configured');
    }
    resend = new Resend(apiKey);
  }
  return resend;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail?: string;
  total: number;
  dueDate: string;
  paymentStatus: 'paid' | 'unpaid' | 'partial';
  emailRemindersSent?: {
    threeDays?: boolean;
    dueDate?: boolean;
    overdue?: number[]; // Array of days when overdue reminders were sent
  };
}

// Run this function daily at 9 AM IST
export const sendDailyEmailReminders = onSchedule({
  schedule: '0 9 * * *', // 9 AM daily
  timeZone: 'Asia/Kolkata',
  region: 'asia-south1',
}, async (event) => {
  console.log('🔔 Starting daily email reminder job...');

    try {
      const db = admin.firestore();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Get all users
      const usersSnapshot = await db.collection('users').get();
      
      let totalReminders = 0;
      let totalUsers = 0;

      for (const userDoc of usersSnapshot.docs) {
        const userId = userDoc.id;
        const userData = userDoc.data();
        
        // Skip if user doesn't have email reminder feature (free plan)
        if (!userData.plan || userData.plan === 'free') {
          continue;
        }

        totalUsers++;

        // Get all unpaid invoices for this user
        const invoicesSnapshot = await db
          .collection('users')
          .doc(userId)
          .collection('invoices')
          .where('paymentStatus', 'in', ['unpaid', 'partial'])
          .get();

        for (const invoiceDoc of invoicesSnapshot.docs) {
          const invoice = { id: invoiceDoc.id, ...invoiceDoc.data() } as Invoice;
          
          // Skip if no customer email
          if (!invoice.customerEmail) {
            continue;
          }

          const dueDate = new Date(invoice.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          
          const daysDiff = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          const reminders = invoice.emailRemindersSent || {};
          
          // 3 days before due date
          if (daysDiff === 3 && !reminders.threeDays) {
            await send3DayReminder(userId, invoice, userData);
            await updateReminderStatus(userId, invoice.id, { threeDays: true });
            totalReminders++;
          }
          
          // On due date
          if (daysDiff === 0 && !reminders.dueDate) {
            await sendDueDateReminder(userId, invoice, userData);
            await updateReminderStatus(userId, invoice.id, { dueDate: true });
            totalReminders++;
          }
          
          // Overdue (send on days 1, 3, 7, 14, 30)
          if (daysDiff < 0) {
            const daysOverdue = Math.abs(daysDiff);
            const overdueReminders = reminders.overdue || [];
            
            if ([1, 3, 7, 14, 30].includes(daysOverdue) && !overdueReminders.includes(daysOverdue)) {
              await sendOverdueReminder(userId, invoice, userData, daysOverdue);
              await updateReminderStatus(userId, invoice.id, { 
                overdue: [...overdueReminders, daysOverdue] 
              });
              totalReminders++;
            }
          }
        }
      }

      console.log(`✅ Email reminder job completed! Sent ${totalReminders} reminders to ${totalUsers} users`);
      // Void return for scheduled functions

    } catch (error) {
      console.error('❌ Error in email reminder job:', error);
      throw error;
    }
});

// Helper functions
async function send3DayReminder(userId: string, invoice: Invoice, userData: any) {
  try {
    const result = await getResendClient().emails.send({
      from: `${userData.billerName || 'GST Genius'} <reminders@gstgenius.in>`,
      to: invoice.customerEmail!,
      subject: `Reminder: Invoice ${invoice.invoiceNumber} due in 3 days`,
      html: generate3DayReminderHTML(invoice, userData),
    });
    
    console.log(`✅ 3-day reminder sent for invoice ${invoice.invoiceNumber}`);
    return result;
  } catch (error) {
    console.error(`❌ Error sending 3-day reminder for invoice ${invoice.invoiceNumber}:`, error);
    throw error;
  }
}

async function sendDueDateReminder(userId: string, invoice: Invoice, userData: any) {
  try {
    const result = await getResendClient().emails.send({
      from: `${userData.billerName || 'GST Genius'} <reminders@gstgenius.in>`,
      to: invoice.customerEmail!,
      subject: `Payment Due Today: Invoice ${invoice.invoiceNumber}`,
      html: generateDueDateReminderHTML(invoice, userData),
    });
    
    console.log(`✅ Due date reminder sent for invoice ${invoice.invoiceNumber}`);
    return result;
  } catch (error) {
    console.error(`❌ Error sending due date reminder for invoice ${invoice.invoiceNumber}:`, error);
    throw error;
  }
}

async function sendOverdueReminder(userId: string, invoice: Invoice, userData: any, daysOverdue: number) {
  try {
    const result = await getResendClient().emails.send({
      from: `${userData.billerName || 'GST Genius'} <reminders@gstgenius.in>`,
      to: invoice.customerEmail!,
      subject: `OVERDUE: Invoice ${invoice.invoiceNumber} - ${daysOverdue} days past due`,
      html: generateOverdueReminderHTML(invoice, userData, daysOverdue),
    });
    
    console.log(`✅ Overdue reminder sent for invoice ${invoice.invoiceNumber} (${daysOverdue} days)`);
    return result;
  } catch (error) {
    console.error(`❌ Error sending overdue reminder for invoice ${invoice.invoiceNumber}:`, error);
    throw error;
  }
}

async function updateReminderStatus(userId: string, invoiceId: string, status: any) {
  const db = admin.firestore();
  const invoiceRef = db.collection('users').doc(userId).collection('invoices').doc(invoiceId);
  
  await invoiceRef.update({
    [`emailRemindersSent.${Object.keys(status)[0]}`]: Object.values(status)[0],
  });
}

// HTML Templates (simplified versions)
function generate3DayReminderHTML(invoice: Invoice, userData: any): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #667eea;">Payment Reminder</h2>
      <p>Dear ${invoice.customerName},</p>
      <p>This is a friendly reminder that your invoice payment is due in <strong>3 days</strong>.</p>
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
        <p><strong>Amount Due:</strong> ₹${invoice.total.toLocaleString('en-IN')}</p>
        <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}</p>
      </div>
      <p>Thank you,<br>${userData.billerName}</p>
      <p style="color: #999; font-size: 12px;">Powered by GST Genius</p>
    </div>
  `;
}

function generateDueDateReminderHTML(invoice: Invoice, userData: any): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #f59e0b;">Payment Due Today</h2>
      <p>Dear ${invoice.customerName},</p>
      <p>This is a reminder that your invoice payment is due <strong>today</strong>.</p>
      <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
        <p><strong>Amount Due:</strong> ₹${invoice.total.toLocaleString('en-IN')}</p>
        <p><strong>Due Date:</strong> TODAY</p>
      </div>
      <p>Please arrange for payment at your earliest convenience.</p>
      <p>Thank you,<br>${userData.billerName}</p>
      <p style="color: #999; font-size: 12px;">Powered by GST Genius</p>
    </div>
  `;
}

function generateOverdueReminderHTML(invoice: Invoice, userData: any, daysOverdue: number): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ef4444;">Payment Overdue</h2>
      <p>Dear ${invoice.customerName},</p>
      <p>This invoice is now <strong>${daysOverdue} days overdue</strong>. We kindly request immediate payment.</p>
      <div style="background: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
        <p><strong>Amount Due:</strong> ₹${invoice.total.toLocaleString('en-IN')}</p>
        <p><strong>Days Overdue:</strong> ${daysOverdue} days</p>
      </div>
      <p>If you're experiencing difficulties, please contact us to discuss payment arrangements.</p>
      <p>Regards,<br>${userData.billerName}</p>
      <p style="color: #999; font-size: 12px;">Powered by GST Genius</p>
    </div>
  `;
}

// Manual trigger function (for testing)
export const triggerEmailReminders = onCall({
  region: 'asia-south1',
}, async (request) => {
  // Require authentication
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  console.log('🔔 Manual email reminder trigger...');
  
  // Note: Cannot directly call scheduled function, would need to refactor logic into shared function
  // For now, return instruction to use scheduled function or refactor
  return { 
    success: true, 
    message: 'Use sendDailyEmailReminders scheduled function or refactor logic into shared helper' 
  };
});
