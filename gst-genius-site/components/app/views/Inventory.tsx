'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { db } from '@/lib/firebaseConfig';
import { collection, getDocs, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Package, Plus, Trash2, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string;
  category: string;
  unit: string;
  stockQuantity: number;
  minStockLevel: number;
  unitPrice: number;
  sellingPrice: number;
  lastUpdated: string;
}

interface InventoryProps {
  user: any;
  setView: (view: string) => void;
}

export default function Inventory({ user, setView }: InventoryProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    description: '',
    category: 'General',
    unit: 'Piece',
    stockQuantity: 0,
    minStockLevel: 10,
    unitPrice: 0,
    sellingPrice: 0
  });

  useEffect(() => {
    loadProducts();
  }, [user]);

  async function loadProducts() {
    if (!user) return;
    
    try {
      const productsRef = collection(db, `users/${user.uid}/products`);
      const productsSnap = await getDocs(productsRef);
      const prods = productsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Product[];
      
      setProducts(prods);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  }

  async function addProduct() {
    if (!formData.name || !formData.sku) {
      alert('Please fill in product name and SKU');
      return;
    }

    try {
      const productsRef = collection(db, `users/${user.uid}/products`);
      
      await addDoc(productsRef, {
        ...formData,
        lastUpdated: new Date().toISOString(),
        createdAt: new Date().toISOString()
      });

      // Reset form
      setFormData({
        name: '',
        sku: '',
        description: '',
        category: 'General',
        unit: 'Piece',
        stockQuantity: 0,
        minStockLevel: 10,
        unitPrice: 0,
        sellingPrice: 0
      });
      
      setShowAddDialog(false);
      await loadProducts();
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Failed to add product');
    }
  }

  async function updateStock(productId: string, change: number) {
    try {
      const product = products.find(p => p.id === productId);
      if (!product) return;

      const newQuantity = Math.max(0, product.stockQuantity + change);
      
      const productRef = doc(db, `users/${user.uid}/products`, productId);
      await updateDoc(productRef, {
        stockQuantity: newQuantity,
        lastUpdated: new Date().toISOString()
      });

      await loadProducts();
    } catch (error) {
      console.error('Error updating stock:', error);
    }
  }

  async function deleteProduct(productId: string) {
    if (!confirm('Delete this product from inventory?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user.uid}/products`, productId));
      await loadProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  }

  const lowStockProducts = products.filter(p => p.stockQuantity <= p.minStockLevel);
  const totalValue = products.reduce((sum, p) => sum + (p.stockQuantity * p.unitPrice), 0);
  const totalItems = products.reduce((sum, p) => sum + p.stockQuantity, 0);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button onClick={() => setView('dashboard')} variant="ghost" className="mb-2">
            ← Back to Dashboard
          </Button>
          <h2 className="text-3xl font-bold flex items-center gap-2">
            <Package className="w-8 h-8" />
            Inventory Management
          </h2>
          <p className="text-gray-600 mt-1">
            Track products, manage stock levels, and monitor inventory value
          </p>
        </div>
        
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
              <DialogDescription>
                Add a product to your inventory
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium mb-2">Product Name *</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g. iPhone 15 Pro"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">SKU *</label>
                <Input
                  value={formData.sku}
                  onChange={(e) => setFormData({...formData, sku: e.target.value})}
                  placeholder="e.g. IP15P-256-BLK"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Product description"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Category</label>
                  <Input
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Unit</label>
                  <Input
                    value={formData.unit}
                    onChange={(e) => setFormData({...formData, unit: e.target.value})}
                    placeholder="Piece, Kg, etc."
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Opening Stock</label>
                  <Input
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({...formData, stockQuantity: Number(e.target.value)})}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Min Stock Level</label>
                  <Input
                    type="number"
                    value={formData.minStockLevel}
                    onChange={(e) => setFormData({...formData, minStockLevel: Number(e.target.value)})}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Unit Price (₹)</label>
                  <Input
                    type="number"
                    value={formData.unitPrice}
                    onChange={(e) => setFormData({...formData, unitPrice: Number(e.target.value)})}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Selling Price (₹)</label>
                  <Input
                    type="number"
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({...formData, sellingPrice: Number(e.target.value)})}
                  />
                </div>
              </div>
              
              <Button onClick={addProduct} className="w-full">
                Add Product
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{products.length}</div>
          <div className="text-sm text-gray-600">Total Products</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{totalItems}</div>
          <div className="text-sm text-gray-600">Total Items</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-red-600">{lowStockProducts.length}</div>
          <div className="text-sm text-gray-600">Low Stock</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">₹{totalValue.toFixed(0)}</div>
          <div className="text-sm text-gray-600">Inventory Value</div>
        </Card>
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <Card className="p-4 bg-orange-50 border-orange-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-orange-900 mb-1">Low Stock Alert</h3>
              <p className="text-sm text-orange-800">
                {lowStockProducts.length} product(s) are running low on stock
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Products List */}
      {products.length === 0 ? (
        <Card className="p-12 text-center">
          <Package className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Products Yet</h3>
          <p className="text-gray-600 mb-6">
            Add your first product to start managing inventory
          </p>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Your First Product
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {products.map((product) => {
            const isLowStock = product.stockQuantity <= product.minStockLevel;
            const margin = product.sellingPrice - product.unitPrice;
            const marginPercent = product.unitPrice > 0 ? ((margin / product.unitPrice) * 100) : 0;
            
            return (
              <Card key={product.id} className={`p-4 ${isLowStock ? 'border-orange-300 bg-orange-50' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{product.name}</h3>
                      <Badge variant="outline">{product.sku}</Badge>
                      {isLowStock && (
                        <Badge className="bg-orange-500 text-white">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Low Stock
                        </Badge>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Stock</p>
                        <p className="font-medium">{product.stockQuantity} {product.unit}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Min Level</p>
                        <p className="font-medium">{product.minStockLevel} {product.unit}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Unit Price</p>
                        <p className="font-medium">₹{product.unitPrice}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Selling Price</p>
                        <p className="font-medium">₹{product.sellingPrice}</p>
                      </div>
                    </div>
                    
                    <div className="mt-2 flex items-center gap-4 text-sm">
                      <span className="text-gray-600">Category: <span className="font-medium">{product.category}</span></span>
                      <span className={`${marginPercent >= 20 ? 'text-green-600' : 'text-gray-600'}`}>
                        Margin: <span className="font-medium">{marginPercent.toFixed(1)}%</span>
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => updateStock(product.id, -1)}>
                        <TrendingDown className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateStock(product.id, 1)}>
                        <TrendingUp className="w-4 h-4" />
                      </Button>
                    </div>
                    <Button size="sm" variant="destructive" onClick={() => deleteProduct(product.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Info Card */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <Package className="w-5 h-5" />
          Inventory Features
        </h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Track stock levels in real-time</li>
          <li>Get low stock alerts automatically</li>
          <li>Monitor inventory value and margins</li>
          <li>Add/remove stock with quick buttons</li>
          <li>Categorize products for better organization</li>
        </ul>
      </Card>
    </div>
  );
}
