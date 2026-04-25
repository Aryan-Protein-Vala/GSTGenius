// TDS Management Service

import { db } from './firebaseConfig';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import type { TDSDeduction, TDSCertificate, TDSSection } from './types/tds';
import { calculateTDS, getQuarter, getFinancialYear } from './types/tds';

// Create TDS deduction
export async function createTDSDeduction(
  userId: string,
  deduction: Omit<TDSDeduction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const deductionRef = doc(collection(db, 'users', userId, 'tdsDeductions'));
  
  await setDoc(deductionRef, {
    ...deduction,
    id: deductionRef.id,
    userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return deductionRef.id;
}

// Get all TDS deductions
export async function getTDSDeductions(userId: string): Promise<TDSDeduction[]> {
  const deductionsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'tdsDeductions'),
      orderBy('deductionDate', 'desc')
    )
  );

  return deductionsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    deductionDate: doc.data().deductionDate?.toDate(),
    challanDate: doc.data().challanDate?.toDate(),
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
  } as TDSDeduction));
}

// Get TDS deductions by quarter
export async function getTDSByQuarter(
  userId: string,
  quarter: string,
  financialYear: string
): Promise<TDSDeduction[]> {
  const deductionsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'tdsDeductions'),
      where('quarter', '==', quarter),
      where('financialYear', '==', financialYear)
    )
  );

  return deductionsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    deductionDate: doc.data().deductionDate?.toDate(),
    challanDate: doc.data().challanDate?.toDate(),
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
  } as TDSDeduction));
}

// Update TDS deduction
export async function updateTDSDeduction(
  userId: string,
  deductionId: string,
  updates: Partial<TDSDeduction>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'tdsDeductions', deductionId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// Generate TDS certificate
export async function generateTDSCertificate(
  userId: string,
  deductionId: string
): Promise<string> {
  const certificateRef = doc(collection(db, 'users', userId, 'tdsCertificates'));
  
  // Get deduction details
  const deductionDoc = await getDocs(
    query(
      collection(db, 'users', userId, 'tdsDeductions'),
      where('id', '==', deductionId)
    )
  );

  if (deductionDoc.empty) throw new Error('Deduction not found');
  
  const deduction = deductionDoc.docs[0].data() as TDSDeduction;

  const certificate: TDSCertificate = {
    id: certificateRef.id,
    userId,
    deductionId,
    certificateNumber: `TDS/${new Date().getFullYear()}/${Math.random().toString(36).substring(7).toUpperCase()}`,
    quarter: deduction.quarter,
    financialYear: deduction.financialYear,
    deducteeName: deduction.deducteeName,
    deducteePAN: deduction.deducteePAN,
    totalAmount: deduction.amount,
    tdsDeducted: deduction.tdsAmount,
    issueDate: new Date(),
    createdAt: new Date(),
  };

  await setDoc(certificateRef, {
    ...certificate,
    issueDate: serverTimestamp(),
    createdAt: serverTimestamp(),
  });

  return certificateRef.id;
}

// Auto-calculate TDS on invoice
export async function calculateInvoiceTDS(
  amount: number,
  section: TDSSection,
  deducteeType: 'individual' | 'company'
): Promise<number> {
  return calculateTDS(amount, section, deducteeType);
}

export default {
  createTDSDeduction,
  getTDSDeductions,
  getTDSByQuarter,
  updateTDSDeduction,
  generateTDSCertificate,
  calculateInvoiceTDS,
};
