
import React, { useState, useCallback, useMemo } from 'react';
import { Product, Bill } from '../types';
import Modal from './Modal';
import ProductBarcodes from './ProductBarcodes';
import { PlusIcon, PencilIcon, TrashIcon, ArchiveBoxIcon, CurrencyDollarIcon, TrophyIcon, BarcodeIcon, ArchiveBoxArrowDownIcon, ArchiveBoxXMarkIcon, ClipboardDocumentListIcon, ShoppingCartIcon, EyeIcon } from './icons';

declare var JsBarcode: any;
declare var JSZip: any;

interface AdminViewProps {
  products: Product[];
  bills: Bill[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
}

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    description?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, description }) => (
    <div className="bg-white dark:bg-gray-800 p-4 md:p-6 rounded-xl shadow-md flex items-center space-x-4">
        <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-full flex-shrink-0">
            {icon}
        </div>
        <div className="min-w-0">
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium truncate">{title}</p>
            <p className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100 truncate">{value}</p>
            {description && <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{description}</p>}
        </div>
    </div>
);


const AdminView: React.FC<AdminViewProps> = ({ products, bills, onAddProduct, onUpdateProduct, onDeleteProduct }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'reports'>('inventory');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBarcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({ name: '', price: '', barcode: '', quantity: '', category: '' });
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Reports State
  const [selectedMonth, setSelectedMonth] = useState(() => {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [viewBill, setViewBill] = useState<Bill | null>(null);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    if (totalProducts === 0) {
        return { 
            totalProducts: 0, 
            totalValue: 0, 
            averagePrice: 0, 
            mostExpensive: null,
            lowStockCount: 0,
        };
    }
    const totalValue = products.reduce((acc, p) => acc + (p.price * p.quantity), 0);
    const averagePrice = products.reduce((acc, p) => acc + p.price, 0) / totalProducts;
    const mostExpensive = products.reduce((max, p) => (p.price > max.price ? p : max), products[0]);
    const lowStockCount = products.filter(p => p.quantity <= 10).length;
    return { totalProducts, totalValue, averagePrice, mostExpensive, lowStockCount };
  }, [products]);

  const reportStats = useMemo(() => {
      const filteredBills = bills.filter(bill => {
          // Simple string match for YYYY-MM in the date string works well for basic reporting
          // Note: bill.date is ISO string (UTC), so timezone might shift the month on the edge.
          // For a more robust solution, we'd parse the date and use local time.
          // For now, let's parse it to be safe.
          const billDate = new Date(bill.date);
          const billMonth = `${billDate.getFullYear()}-${String(billDate.getMonth() + 1).padStart(2, '0')}`;
          return billMonth === selectedMonth;
      });

      const totalRevenue = filteredBills.reduce((acc, bill) => acc + bill.totalAmount, 0);
      const totalOrders = filteredBills.length;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      return { filteredBills, totalRevenue, totalOrders, avgOrderValue };
  }, [bills, selectedMonth]);

  const openAddModal = useCallback(() => {
    setEditingProduct(null);
    setFormData({ name: '', price: '', barcode: Date.now().toString(), quantity: '0', category: 'General' });
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback((product: Product) => {
    setEditingProduct(product);
    setFormData({ 
        name: product.name, 
        price: product.price.toString(), 
        barcode: product.id, 
        quantity: product.quantity.toString(),
        category: product.category || 'General'
    });
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingProduct(null);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const productData = {
      name: formData.name,
      price: parseFloat(formData.price),
      quantity: parseInt(formData.quantity, 10) || 0,
      category: formData.category,
    };

    if (editingProduct) {
      onUpdateProduct({ ...productData, id: editingProduct.id });
    } else {
      onAddProduct(productData);
    }
    closeModal();
  };
  
  const handleDownloadAllBarcodes = useCallback(async () => {
    setIsDownloading(true);

    const zip = new JSZip();
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.left = '-9999px';
    document.body.appendChild(tempContainer);

    for (const product of products) {
        const svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        tempContainer.appendChild(svgElement);
        try {
            JsBarcode(svgElement, product.id, {
                format: "CODE128",
                xmlNs: "http://www.w3.org/2000/svg",
            });

            const serializer = new XMLSerializer();
            let svgString = serializer.serializeToString(svgElement);
            const sanitizedName = product.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            zip.file(`${sanitizedName}_${product.id}.svg`, svgString);

        } catch (e) {
            console.error(`Failed to generate barcode for ${product.id}`, e);
        }
    }

    document.body.removeChild(tempContainer);

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = "product_barcodes.zip";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch(e) {
        console.error("Error generating zip file", e);
        alert("An error occurred while creating the zip file.");
    } finally {
        setIsDownloading(false);
    }
  }, [products]);

  const uniqueCategories = useMemo(() => {
      const cats = new Set(products.map(p => p.category || 'General'));
      return Array.from(cats).sort();
  }, [products]);


  return (
    <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-2 border-b border-gray-200 dark:border-gray-700">
            <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-1 text-gray-900 dark:text-white">Admin Dashboard</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Manage inventory and view sales reports.</p>
            </div>
            <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                 <button
                    onClick={() => setActiveTab('inventory')}
                    className={`px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center space-x-2 ${
                    activeTab === 'inventory' 
                        ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' 
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                >
                    <ArchiveBoxIcon className="h-5 w-5" />
                    <span>Inventory</span>
                </button>
                <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center space-x-2 ${
                    activeTab === 'reports' 
                        ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' 
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                >
                    <ClipboardDocumentListIcon className="h-5 w-5" />
                    <span>Reports</span>
                </button>
            </div>
        </div>

        {activeTab === 'inventory' && (
            <div className="space-y-6 md:space-y-8 animate-slide-in-right">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    <StatCard 
                        title="Total Products"
                        value={stats.totalProducts}
                        icon={<ArchiveBoxIcon className="h-6 w-6 md:h-7 md:w-7 text-primary"/>}
                    />
                    <StatCard 
                        title="Low Stock Items"
                        value={stats.lowStockCount}
                        icon={<ArchiveBoxXMarkIcon className="h-6 w-6 md:h-7 md:w-7 text-amber-500"/>}
                        description="Items with quantity 10 or less"
                    />
                    <StatCard 
                        title="Average Price"
                        value={`₹${stats.averagePrice.toFixed(2)}`}
                        icon={<CurrencyDollarIcon className="h-6 w-6 md:h-7 md:w-7 text-accent"/>}
                    />
                    <StatCard 
                        title="Most Expensive Item"
                        value={stats.mostExpensive ? `₹${stats.mostExpensive.price.toFixed(2)}` : 'N/A'}
                        icon={<TrophyIcon className="h-6 w-6 md:h-7 md:w-7 text-danger"/>}
                        description={stats.mostExpensive?.name}
                    />
                </div>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Product Management</h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <button
                        onClick={() => setBarcodeModalOpen(true)}
                        className="flex-1 md:flex-none bg-white text-gray-700 dark:bg-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 font-bold py-2 px-4 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex items-center justify-center space-x-2 text-sm whitespace-nowrap"
                        >
                        <BarcodeIcon className="h-5 w-5" />
                        <span>Barcodes</span>
                    </button>
                    <button
                        onClick={handleDownloadAllBarcodes}
                        disabled={isDownloading}
                        className="flex-1 md:flex-none bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center space-x-2 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm whitespace-nowrap"
                        >
                        <ArchiveBoxArrowDownIcon className="h-5 w-5" />
                        <span>{isDownloading ? 'Generating...' : 'ZIP'}</span>
                    </button>
                    <button
                    onClick={openAddModal}
                    className="flex-1 md:flex-none bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-secondary transition-colors flex items-center justify-center space-x-2 text-sm whitespace-nowrap"
                    >
                    <PlusIcon className="h-5 w-5" />
                    <span>Add Product</span>
                    </button>
                </div>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-white dark:bg-gray-800 shadow-lg rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-100 dark:bg-gray-700">
                    <tr>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Product Name</th>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Category</th>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Barcode</th>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Price</th>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Quantity</th>
                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {products.map(product => (
                        <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <td className="p-4 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">{product.name}</td>
                        <td className="p-4 text-gray-600 dark:text-gray-400">
                                <span className="px-2 py-1 text-xs rounded-full bg-gray-200 dark:bg-gray-600">{product.category || 'General'}</span>
                        </td>
                        <td className="p-4 font-mono text-gray-600 dark:text-gray-400">{product.id}</td>
                        <td className="p-4 text-gray-800 dark:text-gray-200">₹{product.price.toFixed(2)}</td>
                        <td className="p-4 text-gray-800 dark:text-gray-200">
                            <div className="flex items-center space-x-2">
                                <span>{product.quantity}</span>
                                {product.quantity <= 10 && (
                                    <span className="px-2 py-0.5 text-xs font-semibold text-red-800 bg-red-100 rounded-full dark:bg-red-900/50 dark:text-red-200">
                                        Low Stock
                                    </span>
                                )}
                            </div>
                        </td>
                        <td className="p-4 text-right space-x-2">
                            <button onClick={() => openEditModal(product)} className="text-blue-500 hover:text-blue-700 p-2 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50">
                            <PencilIcon className="h-5 w-5"/>
                            </button>
                            <button onClick={() => onDeleteProduct(product.id)} className="text-danger hover:text-red-700 p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50">
                            <TrashIcon className="h-5 w-5"/>
                            </button>
                        </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
            </div>
            
            {/* Mobile Card View */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
                {products.map(product => (
                    <div key={product.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-3">
                    <div className="flex justify-between items-start">
                        <div className="pr-2">
                            <h3 className="font-bold text-gray-900 dark:text-white leading-tight">{product.name}</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">{product.id}</p>
                        </div>
                        <span className="flex-shrink-0 px-2 py-1 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                            {product.category || 'General'}
                        </span>
                    </div>
                    
                    <div className="flex justify-between items-end text-sm border-t border-b border-gray-50 dark:border-gray-700 py-2">
                        <div className="flex flex-col">
                            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase">Price</span>
                            <span className="font-bold text-gray-800 dark:text-gray-100">₹{product.price.toFixed(2)}</span>
                        </div>
                        <div className="flex flex-col items-end">
                            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase">Stock</span>
                            <div className="flex items-center space-x-1.5">
                                <span className={`font-bold ${product.quantity <= 10 ? 'text-red-600 dark:text-red-400' : 'text-gray-800 dark:text-gray-200'}`}>
                                    {product.quantity}
                                </span>
                                {product.quantity <= 10 && (
                                    <span className="block w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex space-x-3 pt-1">
                        <button 
                            onClick={() => openEditModal(product)}
                            className="flex-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 py-2.5 rounded-lg font-semibold text-sm flex justify-center items-center space-x-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                        >
                            <PencilIcon className="h-4 w-4" />
                            <span>Edit</span>
                        </button>
                        <button 
                            onClick={() => onDeleteProduct(product.id)}
                            className="flex-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 py-2.5 rounded-lg font-semibold text-sm flex justify-center items-center space-x-1.5 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                        >
                            <TrashIcon className="h-4 w-4" />
                            <span>Delete</span>
                        </button>
                    </div>
                    </div>
                ))}
            </div>
            </div>
        )}

        {activeTab === 'reports' && (
            <div className="space-y-6 animate-slide-in-right">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Monthly Sales Report</h2>
                    <div className="flex items-center space-x-2">
                         <label htmlFor="month-picker" className="text-sm font-medium text-gray-700 dark:text-gray-300">Select Month:</label>
                         <input 
                            type="month" 
                            id="month-picker"
                            value={selectedMonth} 
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-primary focus:border-primary"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard 
                        title="Total Revenue" 
                        value={`₹${reportStats.totalRevenue.toFixed(2)}`} 
                        icon={<CurrencyDollarIcon className="h-6 w-6 text-green-500" />} 
                    />
                    <StatCard 
                        title="Total Orders" 
                        value={reportStats.totalOrders} 
                        icon={<ShoppingCartIcon className="h-6 w-6 text-blue-500" />} 
                    />
                     <StatCard 
                        title="Avg. Order Value" 
                        value={`₹${reportStats.avgOrderValue.toFixed(2)}`} 
                        icon={<ClipboardDocumentListIcon className="h-6 w-6 text-purple-500" />} 
                    />
                </div>

                <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                         <h3 className="font-bold text-gray-800 dark:text-gray-100">Transaction History</h3>
                    </div>
                    {reportStats.filteredBills.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-100 dark:bg-gray-700">
                                    <tr>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Date</th>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Order ID</th>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Customer</th>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Items</th>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Total</th>
                                        <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {reportStats.filteredBills.map(bill => (
                                        <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            <td className="p-4 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                                {new Date(bill.date).toLocaleDateString()} {new Date(bill.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                            </td>
                                            <td className="p-4 font-mono text-sm text-gray-800 dark:text-gray-200">{bill.id}</td>
                                            <td className="p-4 text-sm text-gray-800 dark:text-gray-200">
                                                <div>{bill.customerName}</div>
                                                <div className="text-xs text-gray-500">{bill.customerMobile}</div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-600 dark:text-gray-400">
                                                {bill.items.reduce((sum, item) => sum + item.quantity, 0)}
                                            </td>
                                            <td className="p-4 font-bold text-gray-800 dark:text-gray-200">₹{bill.totalAmount.toFixed(2)}</td>
                                            <td className="p-4 text-right">
                                                <button 
                                                    onClick={() => setViewBill(bill)}
                                                    className="text-primary hover:text-secondary p-1 rounded hover:bg-primary/10"
                                                >
                                                    <EyeIcon className="h-5 w-5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                         <div className="text-center py-12">
                            <p className="text-gray-500 dark:text-gray-400">No transactions found for this month.</p>
                        </div>
                    )}
                </div>
            </div>
        )}
      
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingProduct ? 'Edit Product' : 'Add New Product'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Product Name</label>
            <input type="text" name="name" id="name" value={formData.name} onChange={handleChange} required className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent dark:text-white" />
          </div>
           <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
            <input list="categories" type="text" name="category" id="category" value={formData.category} onChange={handleChange} placeholder="e.g., Dairy, Snacks" required className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent dark:text-white" />
            <datalist id="categories">
                {uniqueCategories.map(cat => <option key={cat} value={cat} />)}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Price</label>
                <input type="number" name="price" id="price" value={formData.price} onChange={handleChange} required min="0.01" step="0.01" className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent dark:text-white" />
            </div>
            <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Stock Quantity</label>
                <input type="number" name="quantity" id="quantity" value={formData.quantity} onChange={handleChange} required min="0" step="1" className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent dark:text-white" />
            </div>
          </div>
          <div>
            <label htmlFor="barcode" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Barcode (ID)</label>
            <input type="text" name="barcode" id="barcode" value={formData.barcode} disabled className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-700 dark:text-gray-400" />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={closeModal} className="bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
            <button type="submit" className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-secondary">{editingProduct ? 'Save Changes' : 'Add Product'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isBarcodeModalOpen} onClose={() => setBarcodeModalOpen(false)} title="View & Print Barcodes">
          <ProductBarcodes products={products} />
      </Modal>

      {/* View Bill Modal */}
      <Modal isOpen={!!viewBill} onClose={() => setViewBill(null)} title="Bill Details">
          {viewBill && (
              <div className="space-y-4 text-gray-800 dark:text-gray-200">
                  <div className="flex justify-between items-start border-b border-gray-200 dark:border-gray-700 pb-4">
                      <div>
                          <p className="font-bold text-lg">{viewBill.customerName}</p>
                          <p className="text-sm text-gray-500">{viewBill.customerMobile}</p>
                      </div>
                      <div className="text-right">
                          <p className="font-mono text-sm">{viewBill.id}</p>
                          <p className="text-xs text-gray-500">{new Date(viewBill.date).toLocaleString()}</p>
                      </div>
                  </div>
                  
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    <div className="grid grid-cols-3 font-bold border-b border-gray-200 dark:border-gray-700 pb-1 text-sm">
                        <span>Item</span>
                        <span className="text-center">Qty</span>
                        <span className="text-right">Price</span>
                    </div>
                    {viewBill.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-3 text-sm">
                        <span className="truncate">{item.name}</span>
                        <span className="text-center">{item.quantity}</span>
                        <span className="text-right">₹{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                      <div className="flex justify-between text-sm mb-1">
                          <span>Payment Method:</span>
                          <span className="font-medium">{viewBill.paymentMethod}</span>
                      </div>
                       <div className="flex justify-between font-bold text-xl text-primary">
                        <span>Total:</span>
                        <span>₹{viewBill.totalAmount.toFixed(2)}</span>
                      </div>
                  </div>
              </div>
          )}
      </Modal>
    </div>
  );
};

export default AdminView;
