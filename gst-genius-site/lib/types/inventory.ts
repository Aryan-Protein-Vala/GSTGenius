// Inventory Management Types

export interface Product {
  id: string;
  userId: string;
  organizationId?: string;
  
  // Basic info
  name: string;
  sku: string;
  description?: string;
  category?: string;
  hsnCode?: string;
  
  // Pricing
  costPrice: number;
  sellingPrice: number;
  mrp?: number;
  gstRate: number;
  
  // Inventory
  currentStock: number;
  minStock: number; // Alert threshold
  maxStock?: number;
  unit: string; // pcs, kg, ltr, etc.
  
  // Location
  location?: string;
  warehouse?: string;
  
  // Status
  active: boolean;
  lowStockAlert: boolean;
  
  // Images
  images?: string[];
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  lastRestocked?: Date;
}

export interface StockTransaction {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  productSku: string;
  
  // Transaction details
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  previousStock: number;
  newStock: number;
  
  // Reason
  reason: 'purchase' | 'sale' | 'return' | 'damaged' | 'adjustment' | 'transfer';
  referenceType?: 'invoice' | 'purchase' | 'manual';
  referenceId?: string;
  
  // Notes
  notes?: string;
  
  // Metadata
  createdAt: Date;
  createdBy: string;
}

export interface PurchaseOrder {
  id: string;
  userId: string;
  organizationId?: string;
  
  // PO details
  poNumber: string;
  vendorId?: string;
  vendorName: string;
  
  // Items
  items: PurchaseOrderItem[];
  
  // Financial
  subtotal: number;
  gstAmount: number;
  total: number;
  
  // Dates
  orderDate: Date;
  expectedDeliveryDate?: Date;
  actualDeliveryDate?: Date;
  
  // Status
  status: 'draft' | 'sent' | 'partial' | 'received' | 'cancelled';
  receivedItems: number;
  totalItems: number;
  
  // Notes
  notes?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  receivedQuantity: number;
  costPrice: number;
  gstRate: number;
  amount: number;
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  minStock: number;
  alertType: 'low_stock' | 'out_of_stock';
  acknowledged: boolean;
  createdAt: Date;
}

// Helper functions
export function isLowStock(product: Product): boolean {
  return product.currentStock <= product.minStock && product.currentStock > 0;
}

export function isOutOfStock(product: Product): boolean {
  return product.currentStock <= 0;
}

export function calculateMargin(product: Product): number {
  if (product.costPrice === 0) return 0;
  return ((product.sellingPrice - product.costPrice) / product.costPrice) * 100;
}

export function getStockStatus(product: Product): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (product.currentStock <= 0) return 'out_of_stock';
  if (product.currentStock <= product.minStock) return 'low_stock';
  return 'in_stock';
}

export function getStockStatusColor(status: string): string {
  switch (status) {
    case 'in_stock': return 'green';
    case 'low_stock': return 'orange';
    case 'out_of_stock': return 'red';
    default: return 'gray';
  }
}
