// Cloud Function for Automated Recurring Invoice Generation

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

// Run daily at 8 AM IST to generate recurring invoices
export const generateRecurringInvoices = onSchedule({
  schedule: '0 8 * * *', // 8 AM daily
  timeZone: 'Asia/Kolkata',
  region: 'asia-south1',
}, async (event) => {
  console.log('🔄 Starting recurring invoice generation job...');

  try {
    const db = admin.firestore();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all users
    const usersSnapshot = await db.collection('users').get();
    
    let totalGenerated = 0;
    let totalUsers = 0;

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();
      
      // Skip free users (recurring invoices are Pro+ feature)
      if (!userData.plan || userData.plan === 'free' || userData.plan === 'starter') {
        continue;
      }

      totalUsers++;

      // Get all active recurring invoices for this user
      const recurringSnapshot = await db
        .collection('users')
        .doc(userId)
        .collection('recurringInvoices')
        .where('active', '==', true)
        .get();

      for (const recurringDoc of recurringSnapshot.docs) {
        const recurring = recurringDoc.data();
        
        const nextDate = new Date(recurring.nextInvoiceDate.toDate());
        nextDate.setHours(0, 0, 0, 0);
        
        // Check if today is the day to generate
        if (nextDate.getTime() > today.getTime()) {
          continue;
        }
        
        // Check if end date passed
        if (recurring.endDate) {
          const endDate = new Date(recurring.endDate.toDate());
          endDate.setHours(0, 0, 0, 0);
          if (today > endDate) {
            // Deactivate expired recurring invoice
            await recurringDoc.ref.update({ active: false });
            continue;
          }
        }
        
        // Check if max occurrences reached
        if (recurring.maxOccurrences && recurring.currentOccurrence >= recurring.maxOccurrences) {
          // Deactivate completed recurring invoice
          await recurringDoc.ref.update({ active: false });
          continue;
        }

        // Generate invoice
        try {
          const invoiceRef = db
            .collection('users')
            .doc(userId)
            .collection('invoices')
            .doc();

          const invoiceNumber = `${recurring.invoicePrefix}-${Date.now()}`;
          const invoiceDate = today;
          const dueDate = new Date(today);
          dueDate.setDate(dueDate.getDate() + recurring.dueDays);

          const invoice = {
            invoiceNumber,
            invoiceDate: admin.firestore.Timestamp.fromDate(invoiceDate),
            dueDate: admin.firestore.Timestamp.fromDate(dueDate),
            customerName: recurring.customerName,
            customerEmail: recurring.customerEmail || null,
            customerPhone: recurring.customerPhone || null,
            customerAddress: recurring.customerAddress || null,
            customerGSTIN: recurring.customerGSTIN || null,
            items: recurring.items,
            subtotal: recurring.subtotal,
            cgst: recurring.cgst,
            sgst: recurring.sgst,
            igst: recurring.igst,
            total: recurring.total,
            paymentStatus: 'unpaid',
            recurringInvoiceId: recurringDoc.id,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          };

          await invoiceRef.set(invoice);

          // Calculate next invoice date
          const nextInvoiceDate = calculateNextDate(nextDate, recurring.frequency);

          // Update recurring invoice
          const generatedInvoiceIds = recurring.generatedInvoiceIds || [];
          await recurringDoc.ref.update({
            currentOccurrence: recurring.currentOccurrence + 1,
            lastInvoiceDate: admin.firestore.FieldValue.serverTimestamp(),
            nextInvoiceDate: admin.firestore.Timestamp.fromDate(nextInvoiceDate),
            generatedInvoiceIds: [...generatedInvoiceIds, invoiceRef.id],
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          totalGenerated++;
          console.log(`✅ Generated invoice ${invoiceNumber} for user ${userId}`);

          // Auto-send email if enabled
          if (recurring.autoSend && recurring.customerEmail) {
            // TODO: Trigger email sending
            console.log(`📧 Would send invoice to ${recurring.customerEmail}`);
          }

        } catch (error) {
          console.error(`❌ Error generating invoice for recurring ${recurringDoc.id}:`, error);
        }
      }
    }

    console.log(`✅ Recurring invoice job completed! Generated ${totalGenerated} invoices for ${totalUsers} users`);

  } catch (error) {
    console.error('❌ Error in recurring invoice job:', error);
    throw error;
  }
});

// Helper function to calculate next date
function calculateNextDate(currentDate: Date, frequency: string): Date {
  const next = new Date(currentDate);
  
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  
  return next;
}

// Manual trigger for testing
export const triggerRecurringGeneration = onCall({
  region: 'asia-south1',
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  console.log('🔄 Manual recurring invoice generation trigger...');
  
  // Trigger for specific user only
  const userId = request.auth.uid;
  const db = admin.firestore();
  
  const recurringSnapshot = await db
    .collection('users')
    .doc(userId)
    .collection('recurringInvoices')
    .where('active', '==', true)
    .get();

  const generated = [];
  
  for (const recurringDoc of recurringSnapshot.docs) {
    const recurring = recurringDoc.data();
    
    try {
      const invoiceRef = db
        .collection('users')
        .doc(userId)
        .collection('invoices')
        .doc();

      const invoiceNumber = `${recurring.invoicePrefix}-${Date.now()}`;
      const today = new Date();
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + recurring.dueDays);

      const invoice = {
        invoiceNumber,
        invoiceDate: admin.firestore.Timestamp.fromDate(today),
        dueDate: admin.firestore.Timestamp.fromDate(dueDate),
        customerName: recurring.customerName,
        customerEmail: recurring.customerEmail || null,
        items: recurring.items,
        subtotal: recurring.subtotal,
        cgst: recurring.cgst,
        sgst: recurring.sgst,
        igst: recurring.igst,
        total: recurring.total,
        paymentStatus: 'unpaid',
        recurringInvoiceId: recurringDoc.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await invoiceRef.set(invoice);
      
      const nextDate = calculateNextDate(new Date(), recurring.frequency);
      
      await recurringDoc.ref.update({
        currentOccurrence: recurring.currentOccurrence + 1,
        lastInvoiceDate: admin.firestore.FieldValue.serverTimestamp(),
        nextInvoiceDate: admin.firestore.Timestamp.fromDate(nextDate),
        generatedInvoiceIds: [...(recurring.generatedInvoiceIds || []), invoiceRef.id],
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      generated.push(invoiceNumber);
    } catch (error) {
      console.error(`Error generating invoice:`, error);
    }
  }

  return { success: true, generated, count: generated.length };
});
