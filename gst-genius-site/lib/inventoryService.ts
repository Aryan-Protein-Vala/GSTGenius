// Inventory Management Service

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
  limit,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import type { Product, StockTransaction, PurchaseOrder, StockAlert } from './types/inventory';
import { isLowStock, isOutOfStock } from './types/inventory';

// PRODUCT CRUD

export async function createProduct(
  userId: string,
  productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const productRef = doc(collection(db, 'users', userId, 'products'));
  const productId = productRef.id;

  const product: Product = {
    ...productData,
    id: productId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await setDoc(productRef, {
    ...product,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Create initial stock transaction
  await recordStockTransaction(userId, {
    productId,
    productName: productData.name,
    productSku: productData.sku,
    type: 'in',
    quantity: productData.currentStock,
    previousStock: 0,
    newStock: productData.currentStock,
    reason: 'adjustment',
    notes: 'Initial stock',
    createdBy: userId,
  });

  // Check if needs alert
  if (isLowStock(product) || isOutOfStock(product)) {
    await createStockAlert(userId, product);
  }

  return productId;
}

export async function getProducts(userId: string): Promise<Product[]> {
  const productsSnap = await getDocs(collection(db, 'users', userId, 'products'));

  return productsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    createdAt: doc.data().createdAt?.toDate(),
    updatedAt: doc.data().updatedAt?.toDate(),
    lastRestocked: doc.data().lastRestocked?.toDate(),
  } as Product));
}

export async function getProduct(userId: string, productId: string): Promise<Product | null> {
  const productDoc = await getDoc(doc(db, 'users', userId, 'products', productId));

  if (!productDoc.exists()) return null;

  return {
    ...productDoc.data(),
    id: productDoc.id,
    createdAt: productDoc.data().createdAt?.toDate(),
    updatedAt: productDoc.data().updatedAt?.toDate(),
    lastRestocked: productDoc.data().lastRestocked?.toDate(),
  } as Product;
}

export async function updateProduct(
  userId: string,
  productId: string,
  updates: Partial<Product>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'products', productId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProduct(userId: string, productId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'products', productId));
}

// STOCK MANAGEMENT

export async function adjustStock(
  userId: string,
  productId: string,
  quantity: number,
  reason: string,
  notes?: string
): Promise<void> {
  const product = await getProduct(userId, productId);
  if (!product) throw new Error('Product not found');

  const newStock = product.currentStock + quantity;
  
  if (newStock < 0) {
    throw new Error('Insufficient stock');
  }

  // Update product stock
  await updateDoc(doc(db, 'users', userId, 'products', productId), {
    currentStock: newStock,
    updatedAt: serverTimestamp(),
    ...(quantity > 0 ? { lastRestocked: serverTimestamp() } : {}),
  });

  // Record transaction
  await recordStockTransaction(userId, {
    productId,
    productName: product.name,
    productSku: product.sku,
    type: quantity > 0 ? 'in' : 'out',
    quantity: Math.abs(quantity),
    previousStock: product.currentStock,
    newStock,
    reason: reason as any,
    notes,
    createdBy: userId,
  });

  // Check for alerts
  const updatedProduct = { ...product, currentStock: newStock };
  if (isLowStock(updatedProduct) || isOutOfStock(updatedProduct)) {
    await createStockAlert(userId, updatedProduct);
  }
}

export async function recordStockTransaction(
  userId: string,
  transaction: Omit<StockTransaction, 'id' | 'userId' | 'createdAt'>
): Promise<void> {
  const transactionRef = doc(collection(db, 'users', userId, 'stockTransactions'));

  await setDoc(transactionRef, {
    ...transaction,
    id: transactionRef.id,
    userId,
    createdAt: serverTimestamp(),
  });
}

export async function getStockTransactions(
  userId: string,
  productId?: string
): Promise<StockTransaction[]> {
  let q = collection(db, 'users', userId, 'stockTransactions');

  if (productId) {
    const transactionsQuery = query(
      q,
      where('productId', '==', productId),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const transactionsSnap = await getDocs(transactionsQuery);
    return transactionsSnap.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt?.toDate(),
    } as StockTransaction));
  } else {
    const transactionsQuery = query(
      q,
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const transactionsSnap = await getDocs(transactionsQuery);
    return transactionsSnap.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt?.toDate(),
    } as StockTransaction));
  }
}

// PURCHASE ORDERS

export async function createPurchaseOrder(
  userId: string,
  poData: Omit<PurchaseOrder, 'id' | 'createdAt' | 'updatedAt' | 'receivedItems'>
): Promise<string> {
  const poRef = doc(collection(db, 'users', userId, 'purchaseOrders'));
  const poId = poRef.id;

  const po: PurchaseOrder = {
    ...poData,
    id: poId,
    receivedItems: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await setDoc(poRef, {
    ...po,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return poId;
}

export async function receivePurchaseOrder(
  userId: string,
  poId: string,
  receivedItems: { productId: string; quantity: number }[]
): Promise<void> {
  const poDoc = await getDoc(doc(db, 'users', userId, 'purchaseOrders', poId));
  if (!poDoc.exists()) throw new Error('Purchase order not found');

  const po = poDoc.data() as PurchaseOrder;

  // Update each product stock
  for (const item of receivedItems) {
    await adjustStock(
      userId,
      item.productId,
      item.quantity,
      'purchase',
      `PO: ${po.poNumber}`
    );
  }

  // Update PO status
  const totalReceived = po.receivedItems + receivedItems.length;
  const allReceived = totalReceived >= po.totalItems;

  await updateDoc(doc(db, 'users', userId, 'purchaseOrders', poId), {
    receivedItems: totalReceived,
    status: allReceived ? 'received' : 'partial',
    actualDeliveryDate: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// STOCK ALERTS

export async function createStockAlert(userId: string, product: Product): Promise<void> {
  const alertRef = doc(collection(db, 'users', userId, 'stockAlerts'));

  const alert: StockAlert = {
    id: alertRef.id,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    currentStock: product.currentStock,
    minStock: product.minStock,
    alertType: product.currentStock <= 0 ? 'out_of_stock' : 'low_stock',
    acknowledged: false,
    createdAt: new Date(),
  };

  await setDoc(alertRef, {
    ...alert,
    createdAt: serverTimestamp(),
  });
}

export async function getStockAlerts(userId: string): Promise<StockAlert[]> {
  const alertsQuery = query(
    collection(db, 'users', userId, 'stockAlerts'),
    where('acknowledged', '==', false),
    orderBy('createdAt', 'desc')
  );

  const alertsSnap = await getDocs(alertsQuery);

  return alertsSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    createdAt: doc.data().createdAt?.toDate(),
  } as StockAlert));
}

export async function acknowledgeAlert(userId: string, alertId: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'stockAlerts', alertId), {
    acknowledged: true,
  });
}

// LOW STOCK PRODUCTS

export async function getLowStockProducts(userId: string): Promise<Product[]> {
  const products = await getProducts(userId);
  return products.filter(p => isLowStock(p));
}

export async function getOutOfStockProducts(userId: string): Promise<Product[]> {
  const products = await getProducts(userId);
  return products.filter(p => isOutOfStock(p));
}

// INVENTORY VALUATION

export async function getInventoryValue(userId: string): Promise<{
  totalCost: number;
  totalSelling: number;
  totalProfit: number;
  itemCount: number;
}> {
  const products = await getProducts(userId);

  let totalCost = 0;
  let totalSelling = 0;

  for (const product of products) {
    totalCost += product.costPrice * product.currentStock;
    totalSelling += product.sellingPrice * product.currentStock;
  }

  return {
    totalCost,
    totalSelling,
    totalProfit: totalSelling - totalCost,
    itemCount: products.length,
  };
}

export default {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
  getStockTransactions,
  createPurchaseOrder,
  receivePurchaseOrder,
  createStockAlert,
  getStockAlerts,
  acknowledgeAlert,
  getLowStockProducts,
  getOutOfStockProducts,
  getInventoryValue,
};
