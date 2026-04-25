// Recurring Invoice Service

import { db } from './firebaseConfig';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import type { RecurringInvoice, RecurringFrequency } from './types/recurring';
import { calculateNextInvoiceDate, shouldGenerateInvoice } from './types/recurring';

// Create recurring invoice
export async function createRecurringInvoice(
  userId: string,
  recurringData: Omit<RecurringInvoice, 'id' | 'createdAt' | 'updatedAt' | 'currentOccurrence' | 'generatedInvoiceIds'>
): Promise<string> {
  const recurringRef = doc(collection(db, 'users', userId, 'recurringInvoices'));
  const recurringId = recurringRef.id;

  const recurring: RecurringInvoice = {
    ...recurringData,
    id: recurringId,
    currentOccurrence: 0,
    generatedInvoiceIds: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await setDoc(recurringRef, {
    ...recurring,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return recurringId;
}

// Get all recurring invoices for a user
export async function getRecurringInvoices(userId: string): Promise<RecurringInvoice[]> {
  const recurringSnap = await getDocs(
    collection(db, 'users', userId, 'recurringInvoices')
  );

  return recurringSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    startDate: doc.data().startDate?.toDate(),
    endDate: doc.data().endDate?.toDate(),
    nextInvoiceDate: doc.data().nextInvoiceDate?.toDate(),
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
    lastInvoiceDate: doc.data().lastInvoiceDate?.toDate(),
  } as RecurringInvoice));
}

// Get single recurring invoice
export async function getRecurringInvoice(
  userId: string,
  recurringId: string
): Promise<RecurringInvoice | null> {
  const recurringDoc = await getDoc(
    doc(db, 'users', userId, 'recurringInvoices', recurringId)
  );

  if (!recurringDoc.exists()) return null;

  return {
    ...recurringDoc.data(),
    id: recurringDoc.id,
    startDate: recurringDoc.data().startDate?.toDate(),
    endDate: recurringDoc.data().endDate?.toDate(),
    nextInvoiceDate: recurringDoc.data().nextInvoiceDate?.toDate(),
    createdAt: recurringDoc.data().createdAt?.toDate(),
    updatedAt: recurringDoc.data().updatedAt?.toDate(),
    lastInvoiceDate: recurringDoc.data().lastInvoiceDate?.toDate(),
  } as RecurringInvoice;
}

// Update recurring invoice
export async function updateRecurringInvoice(
  userId: string,
  recurringId: string,
  updates: Partial<RecurringInvoice>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'recurringInvoices', recurringId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// Delete recurring invoice
export async function deleteRecurringInvoice(
  userId: string,
  recurringId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'recurringInvoices', recurringId));
}

// Toggle active status
export async function toggleRecurringInvoice(
  userId: string,
  recurringId: string,
  active: boolean
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'recurringInvoices', recurringId), {
    active,
    updatedAt: serverTimestamp(),
  });
}

// Generate invoice from recurring template
export async function generateInvoiceFromRecurring(
  userId: string,
  recurringId: string
): Promise<string> {
  const recurring = await getRecurringInvoice(userId, recurringId);
  if (!recurring) throw new Error('Recurring invoice not found');

  // Check if should generate
  if (!shouldGenerateInvoice(recurring)) {
    throw new Error('Not time to generate invoice yet');
  }

  // Create new invoice
  const invoiceRef = doc(collection(db, 'users', userId, 'invoices'));
  const invoiceNumber = `${recurring.invoicePrefix}-${Date.now()}`;
  const invoiceDate = new Date();
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + recurring.dueDays);

  const invoice = {
    invoiceNumber,
    invoiceDate,
    dueDate,
    customerName: recurring.customerName,
    customerEmail: recurring.customerEmail,
    customerPhone: recurring.customerPhone,
    customerAddress: recurring.customerAddress,
    customerGSTIN: recurring.customerGSTIN,
    items: recurring.items,
    subtotal: recurring.subtotal,
    cgst: recurring.cgst,
    sgst: recurring.sgst,
    igst: recurring.igst,
    total: recurring.total,
    paymentStatus: 'unpaid' as const,
    recurringInvoiceId: recurringId,
    createdAt: serverTimestamp(),
  };

  await setDoc(invoiceRef, invoice);

  // Update recurring invoice
  const nextDate = calculateNextInvoiceDate(
    recurring.nextInvoiceDate,
    recurring.frequency
  );

  await updateDoc(doc(db, 'users', userId, 'recurringInvoices', recurringId), {
    currentOccurrence: recurring.currentOccurrence + 1,
    lastInvoiceDate: serverTimestamp(),
    nextInvoiceDate: nextDate,
    generatedInvoiceIds: [...recurring.generatedInvoiceIds, invoiceRef.id],
    updatedAt: serverTimestamp(),
  });

  // Auto-send email if enabled
  if (recurring.autoSend && recurring.customerEmail) {
    // TODO: Send email via email service
    console.log(`Auto-sending invoice ${invoiceNumber} to ${recurring.customerEmail}`);
  }

  return invoiceRef.id;
}

// Get all recurring invoices that need to generate today
export async function getRecurringInvoicesToGenerate(
  userId: string
): Promise<RecurringInvoice[]> {
  const allRecurring = await getRecurringInvoices(userId);
  return allRecurring.filter(shouldGenerateInvoice);
}

// Batch generate all due invoices for a user
export async function generateAllDueInvoices(userId: string): Promise<string[]> {
  const dueRecurring = await getRecurringInvoicesToGenerate(userId);
  const generatedIds: string[] = [];

  for (const recurring of dueRecurring) {
    try {
      const invoiceId = await generateInvoiceFromRecurring(userId, recurring.id);
      generatedIds.push(invoiceId);
    } catch (error) {
      console.error(`Failed to generate invoice for recurring ${recurring.id}:`, error);
    }
  }

  return generatedIds;
}

export default {
  createRecurringInvoice,
  getRecurringInvoices,
  getRecurringInvoice,
  updateRecurringInvoice,
  deleteRecurringInvoice,
  toggleRecurringInvoice,
  generateInvoiceFromRecurring,
  getRecurringInvoicesToGenerate,
  generateAllDueInvoices,
};
