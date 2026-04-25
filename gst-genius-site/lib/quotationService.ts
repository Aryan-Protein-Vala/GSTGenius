// Quotation/Estimate Service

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
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import type { Quotation, QuotationStatus } from './types/quotation';
import { isQuotationExpired } from './types/quotation';

// Create quotation
export async function createQuotation(
  userId: string,
  quotationData: Omit<Quotation, 'id' | 'createdAt' | 'updatedAt' | 'convertedToInvoice'>
): Promise<string> {
  const quotationRef = doc(collection(db, 'users', userId, 'quotations'));
  const quotationId = quotationRef.id;

  const quotation: Quotation = {
    ...quotationData,
    id: quotationId,
    convertedToInvoice: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await setDoc(quotationRef, {
    ...quotation,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return quotationId;
}

// Get all quotations
export async function getQuotations(userId: string): Promise<Quotation[]> {
  const quotationsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'quotations'),
      orderBy('quotationDate', 'desc')
    )
  );

  return quotationsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    quotationDate: doc.data().quotationDate?.toDate(),
    validUntil: doc.data().validUntil?.toDate(),
    sentAt: doc.data().sentAt?.toDate(),
    viewedAt: doc.data().viewedAt?.toDate(),
    respondedAt: doc.data().respondedAt?.toDate(),
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
  } as Quotation));
}

// Get single quotation
export async function getQuotation(
  userId: string,
  quotationId: string
): Promise<Quotation | null> {
  const quotationDoc = await getDoc(
    doc(db, 'users', userId, 'quotations', quotationId)
  );

  if (!quotationDoc.exists()) return null;

  const data = quotationDoc.data();
  return {
    ...data,
    id: quotationDoc.id,
    quotationDate: data.quotationDate?.toDate(),
    validUntil: data.validUntil?.toDate(),
    sentAt: data.sentAt?.toDate(),
    viewedAt: data.viewedAt?.toDate(),
    respondedAt: data.respondedAt?.toDate(),
    createdAt: data.createdAt?.toDate(),
    updatedAt: data.updatedAt?.toDate(),
  } as Quotation;
}

// Update quotation
export async function updateQuotation(
  userId: string,
  quotationId: string,
  updates: Partial<Quotation>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'quotations', quotationId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// Delete quotation
export async function deleteQuotation(
  userId: string,
  quotationId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'quotations', quotationId));
}

// Update quotation status
export async function updateQuotationStatus(
  userId: string,
  quotationId: string,
  status: QuotationStatus
): Promise<void> {
  const updates: any = {
    status,
    updatedAt: serverTimestamp(),
  };

  if (status === 'sent') {
    updates.sentAt = serverTimestamp();
  } else if (status === 'viewed') {
    updates.viewedAt = serverTimestamp();
  } else if (status === 'accepted' || status === 'rejected') {
    updates.respondedAt = serverTimestamp();
  }

  await updateDoc(doc(db, 'users', userId, 'quotations', quotationId), updates);
}

// Convert quotation to invoice
export async function convertToInvoice(
  userId: string,
  quotationId: string
): Promise<string> {
  const quotation = await getQuotation(userId, quotationId);
  if (!quotation) throw new Error('Quotation not found');

  if (quotation.status !== 'accepted') {
    throw new Error('Only accepted quotations can be converted to invoices');
  }

  if (quotation.convertedToInvoice) {
    throw new Error('Quotation already converted to invoice');
  }

  // Create invoice
  const invoiceRef = doc(collection(db, 'users', userId, 'invoices'));
  const invoiceNumber = `INV-${Date.now()}`;
  const invoiceDate = new Date();
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 30); // 30 days payment term

  const invoice = {
    invoiceNumber,
    invoiceDate,
    dueDate,
    customerName: quotation.customerName,
    customerEmail: quotation.customerEmail,
    customerPhone: quotation.customerPhone,
    customerAddress: quotation.customerAddress,
    customerGSTIN: quotation.customerGSTIN,
    items: quotation.items,
    subtotal: quotation.subtotal,
    cgst: quotation.cgst,
    sgst: quotation.sgst,
    igst: quotation.igst,
    total: quotation.total,
    discount: quotation.discount,
    discountType: quotation.discountType,
    notes: quotation.notes,
    paymentStatus: 'unpaid' as const,
    quotationId: quotationId,
    createdAt: serverTimestamp(),
  };

  await setDoc(invoiceRef, invoice);

  // Update quotation
  await updateDoc(doc(db, 'users', userId, 'quotations', quotationId), {
    convertedToInvoice: true,
    invoiceId: invoiceRef.id,
    updatedAt: serverTimestamp(),
  });

  return invoiceRef.id;
}

// Get quotations by status
export async function getQuotationsByStatus(
  userId: string,
  status: QuotationStatus
): Promise<Quotation[]> {
  const quotationsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'quotations'),
      where('status', '==', status),
      orderBy('quotationDate', 'desc')
    )
  );

  return quotationsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    quotationDate: doc.data().quotationDate?.toDate(),
    validUntil: doc.data().validUntil?.toDate(),
    sentAt: doc.data().sentAt?.toDate(),
    viewedAt: doc.data().viewedAt?.toDate(),
    respondedAt: doc.data().respondedAt?.toDate(),
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
  } as Quotation));
}

// Check and update expired quotations
export async function updateExpiredQuotations(userId: string): Promise<number> {
  const quotations = await getQuotations(userId);
  let updatedCount = 0;

  for (const quotation of quotations) {
    if (
      quotation.status === 'sent' &&
      isQuotationExpired(quotation)
    ) {
      await updateQuotationStatus(userId, quotation.id, 'expired');
      updatedCount++;
    }
  }

  return updatedCount;
}

// Get quotation statistics
export async function getQuotationStats(userId: string): Promise<{
  total: number;
  draft: number;
  sent: number;
  accepted: number;
  rejected: number;
  expired: number;
  acceptanceRate: number;
  totalValue: number;
  acceptedValue: number;
}> {
  const quotations = await getQuotations(userId);

  const stats = {
    total: quotations.length,
    draft: 0,
    sent: 0,
    accepted: 0,
    rejected: 0,
    expired: 0,
    acceptanceRate: 0,
    totalValue: 0,
    acceptedValue: 0,
  };

  for (const quotation of quotations) {
    switch (quotation.status) {
      case 'draft':
        stats.draft++;
        break;
      case 'sent':
        stats.sent++;
        break;
      case 'accepted':
        stats.accepted++;
        stats.acceptedValue += quotation.total;
        break;
      case 'rejected':
        stats.rejected++;
        break;
      case 'expired':
        stats.expired++;
        break;
    }

    stats.totalValue += quotation.total;
  }

  const totalResponded = stats.accepted + stats.rejected;
  stats.acceptanceRate =
    totalResponded > 0 ? (stats.accepted / totalResponded) * 100 : 0;

  return stats;
}

// Duplicate quotation
export async function duplicateQuotation(
  userId: string,
  quotationId: string
): Promise<string> {
  const quotation = await getQuotation(userId, quotationId);
  if (!quotation) throw new Error('Quotation not found');

  const newQuotationNumber = `${quotation.quotationNumber}-COPY`;
  const today = new Date();
  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 30);

  return createQuotation(userId, {
    ...quotation,
    quotationNumber: newQuotationNumber,
    quotationDate: today,
    validUntil,
    status: 'draft',
    sentAt: undefined,
    viewedAt: undefined,
    respondedAt: undefined,
  });
}

export default {
  createQuotation,
  getQuotations,
  getQuotation,
  updateQuotation,
  deleteQuotation,
  updateQuotationStatus,
  convertToInvoice,
  getQuotationsByStatus,
  updateExpiredQuotations,
  getQuotationStats,
  duplicateQuotation,
};
