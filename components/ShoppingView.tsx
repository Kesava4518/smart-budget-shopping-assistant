
import React, { useState, useMemo, useCallback } from 'react';
import { Product, CartItem, Bill } from '../types';
import { getGeminiSuggestions } from '../services/geminiService';
import BudgetTracker from './BudgetTracker';
import ProductCard from './ProductCard';
import CartItemComponent from './CartItem';
import Modal from './Modal';
import BarcodeScanner from './BarcodeScanner';
import Toast from './Toast';
import { LightBulbIcon, ReceiptIcon, TrashIcon, ExclamationTriangleIcon, QrCodeIcon, CreditCardIcon, ArrowLeftIcon, PrinterIcon, ShoppingCartIcon, PlusIcon, EyeIcon, EyeSlashIcon, MagnifyingGlassIcon } from './icons';

interface ShoppingViewProps {
  products: Product[];
  onSaveBill: (bill: Bill) => void;
}

type CheckoutStage = 'details' | 'payment' | 'bill';

const ShoppingView: React.FC<ShoppingViewProps> = ({ products, onSaveBill }) => {
  const [budget, setBudget] = useState<number | null>(null);
  const [budgetInput, setBudgetInput] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [isSuggestionModalOpen, setSuggestionModalOpen] = useState(false);
  const [isClearCartModalOpen, setClearCartModalOpen] = useState(false);
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [isManualAddModalOpen, setManualAddModalOpen] = useState(false);
  const [isCatalogVisible, setCatalogVisible] = useState(true);
  const [geminiSuggestion, setGeminiSuggestion] = useState('');
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [manualSearchTerm, setManualSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [scannedProductInfo, setScannedProductInfo] = useState<Product | null>(null);
  
  // Checkout State
  const [checkoutStage, setCheckoutStage] = useState<CheckoutStage>('details');
  const [customerDetails, setCustomerDetails] = useState({ name: '', mobile: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [currentOrderId, setCurrentOrderId] = useState('');
  const [billDate, setBillDate] = useState('');

  const total = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [cart]);

  const isOverBudget = useMemo(() => {
    return budget !== null && total > budget;
  }, [total, budget]);

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category || 'General'));
    return ['All', ...Array.from(cats).sort()];
  }, [products]);

  const handleSetBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const newBudget = parseFloat(budgetInput);
    if (!isNaN(newBudget) && newBudget > 0) {
      setBudget(newBudget);
    }
  };
  
  const handleAddToCart = useCallback((product: Product) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  }, []);

  const handleManualAddProduct = (product: Product) => {
    handleAddToCart(product);
    setScannedProductInfo(product); // Reuse the toast for feedback
  };

  const handleUpdateQuantity = useCallback((productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCart(prevCart => prevCart.filter(item => item.id !== productId));
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.id === productId ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  }, []);
  
  const handleClearCart = useCallback(() => {
    setCart([]);
    setClearCartModalOpen(false);
  }, []);
  
  const handleStartCheckout = () => {
    setCheckoutStage('details');
    setCustomerDetails({ name: '', mobile: '' });
    setPaymentMethod('');
    const newOrderId = `SBS-${Date.now().toString().slice(-6)}`;
    setCurrentOrderId(newOrderId);
    setBillDate(new Date().toLocaleString());
    setCheckoutModalOpen(true);
  };

  const handleGenerateBill = () => {
    const newBill: Bill = {
        id: currentOrderId,
        date: new Date().toISOString(),
        customerName: customerDetails.name,
        customerMobile: customerDetails.mobile,
        items: [...cart],
        totalAmount: total,
        paymentMethod: paymentMethod
    };
    onSaveBill(newBill);
    setCheckoutStage('bill');
  };

  const handleNewSession = () => {
    setCart([]);
    setBudget(null);
    setBudgetInput('');
    setCheckoutModalOpen(false);
  };

  const handlePrintBill = () => {
    window.print();
  };

  const handleGetSuggestions = async () => {
    if (budget === null) return;
    setIsLoadingSuggestion(true);
    setSuggestionModalOpen(true);
    setError('');
    setGeminiSuggestion('');
    try {
      const suggestion = await getGeminiSuggestions(cart, budget, total);
      setGeminiSuggestion(suggestion);
    } catch (err) {
      setError('Failed to get suggestions. Please try again.');
      console.error(err);
    } finally {
      setIsLoadingSuggestion(false);
    }
  };

  const handleBarcodeScanned = useCallback((barcode: string) => {
    setScannerOpen(false);
    const product = products.find(p => p.id === barcode);
    if (product) {
      handleAddToCart(product);
      setScannedProductInfo(product);
    } else {
      alert(`Product with barcode ${barcode} not found.`);
    }
  }, [products, handleAddToCart]);

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            product.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || (product.category || 'General') === selectedCategory;
      return matchesSearch && matchesCategory;
    });

    switch (sortBy) {
        case 'name-asc':
            return filtered.sort((a, b) => a.name.localeCompare(b.name));
        case 'name-desc':
            return filtered.sort((a, b) => b.name.localeCompare(a.name));
        case 'price-asc':
            return filtered.sort((a, b) => a.price - b.price);
        case 'price-desc':
            return filtered.sort((a, b) => b.price - a.price);
        default:
            return filtered;
    }
  }, [products, searchTerm, sortBy, selectedCategory]);

  const manualAddSearchResults = useMemo(() => {
      if (!manualSearchTerm) return [];
      return products.filter(product => 
        product.name.toLowerCase().includes(manualSearchTerm.toLowerCase()) ||
        product.id.toLowerCase().includes(manualSearchTerm.toLowerCase())
      ).slice(0, 10); // Limit results
  }, [products, manualSearchTerm]);

  const renderCheckoutContent = () => {
    switch(checkoutStage) {
        case 'details':
            return (
                <form onSubmit={(e) => { e.preventDefault(); setCheckoutStage('payment'); }} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                        <input type="text" id="name" value={customerDetails.name} onChange={e => setCustomerDetails({...customerDetails, name: e.target.value})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent" required />
                    </div>
                    <div>
                        <label htmlFor="mobile" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mobile Number</label>
                        <input type="tel" id="mobile" value={customerDetails.mobile} onChange={e => setCustomerDetails({...customerDetails, mobile: e.target.value})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:ring-primary focus:border-primary bg-transparent" required />
                    </div>
                    <button type="submit" className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-secondary transition-colors flex justify-center items-center space-x-2">
                        <CreditCardIcon className="h-5 w-5" />
                        <span>Proceed to Payment</span>
                    </button>
                </form>
            );
        case 'payment':
            return (
                <div className="space-y-4">
                    <h4 className="font-semibold text-lg">Select Payment Method</h4>
                    <div className="space-y-2">
                        {['Credit/Debit Card', 'Cash', 'UPI'].map(method => (
                             <label key={method} className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${paymentMethod === method ? 'bg-primary/10 border-primary ring-2 ring-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                                <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="h-4 w-4 text-primary focus:ring-primary border-gray-300" />
                                <span>{method}</span>
                             </label>
                        ))}
                    </div>
                    <div className="flex items-center space-x-4">
                        <button onClick={() => setCheckoutStage('details')} className="w-full bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200 font-bold py-3 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors flex justify-center items-center space-x-2">
                           <ArrowLeftIcon className="h-5 w-5" />
                           <span>Back</span>
                        </button>
                        <button onClick={handleGenerateBill} disabled={!paymentMethod} className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-secondary transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex justify-center items-center space-x-2">
                            <ReceiptIcon className="h-5 w-5" />
                            <span>Generate Bill</span>
                        </button>
                    </div>
                </div>
            );
        case 'bill':
            return (
              <div>
                {/* On-Screen Bill View */}
                <div className="space-y-4 text-gray-800 dark:text-gray-200" id="bill-preview">
                  <div className="text-center">
                    <h3 className="text-2xl font-bold">Final Bill</h3>
                    <p className="text-sm text-gray-500">Thank you for shopping!</p>
                  </div>
                  <div className="border-t border-b py-2 space-y-1 dark:border-gray-600">
                    <p><strong>Order ID:</strong> {currentOrderId}</p>
                    <p><strong>Date:</strong> {billDate}</p>
                    <p><strong>Name:</strong> {customerDetails.name}</p>
                    <p><strong>Mobile:</strong> {customerDetails.mobile}</p>
                    <p><strong>Payment:</strong> {paymentMethod}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 font-bold border-b pb-1 dark:border-gray-600">
                        <span>Item</span>
                        <span className="text-center">Qty</span>
                        <span className="text-right">Price</span>
                    </div>
                    {cart.map(item => (
                      <div key={item.id} className="grid grid-cols-3">
                        <span>{item.name}</span>
                        <span className="text-center">{item.quantity}</span>
                        <span className="text-right">₹{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-2 border-t dark:border-gray-600 flex justify-between font-bold text-2xl text-primary">
                    <span>Total:</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>
                  <div className="text-center pt-4 mt-4 border-t dark:border-gray-600">
                    <p className="text-sm text-gray-500 italic">Thank you for your purchase! We hope to see you again soon.</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-col space-y-3 no-print">
                   <button onClick={handlePrintBill} className="w-full bg-gray-700 text-white font-bold py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors flex justify-center items-center space-x-2">
                       <PrinterIcon className="h-5 w-5" />
                       <span>Print Bill</span>
                   </button>
                   <button onClick={handleNewSession} className="w-full bg-secondary text-white font-bold py-3 px-4 rounded-lg hover:bg-primary transition-colors">
                    Start New Shopping Session
                   </button>
                </div>
              </div>
            );
    }
  }
  
  const getCheckoutModalTitle = () => {
    switch(checkoutStage) {
        case 'details': return 'Customer Details';
        case 'payment': return 'Payment Method';
        case 'bill': return 'Final Bill';
        default: return 'Checkout';
    }
  }

  if (budget === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh]">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl text-center transform transition-all hover:scale-105">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
            <ShoppingCartIcon className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">Welcome!</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-8">Set your shopping budget to activate the smart assistant.</p>
          <form onSubmit={handleSetBudget} className="flex flex-col space-y-4">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 dark:text-gray-400 font-bold">₹</span>
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="Enter amount (e.g., 5000)"
                className="w-full pl-8 pr-4 py-4 text-lg border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-4 focus:ring-primary/20 focus:border-primary bg-gray-50 dark:bg-gray-900 transition-all"
                min="1"
                step="0.01"
                required
              />
            </div>
            <button type="submit" className="w-full bg-gradient-to-r from-primary to-secondary text-white font-bold py-4 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all">
              Start Shopping
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed top-20 right-4 z-50">
        {scannedProductInfo && <Toast product={scannedProductInfo} onClose={() => setScannedProductInfo(null)} />}
      </div>

      {/* Hero Section */}
      <div className="mb-6 bg-gradient-to-r from-gray-900 to-gray-800 dark:from-gray-800 dark:to-black rounded-2xl shadow-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary opacity-10 rounded-full -ml-10 -mb-10 blur-2xl"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-2">Shopping Dashboard</h2>
                <div className="flex flex-wrap gap-3 mt-2">
                    <div className="bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                        <span className="text-[10px] text-gray-400 block uppercase tracking-wider">Budget</span>
                        <span className="font-bold text-lg">₹{budget.toFixed(2)}</span>
                    </div>
                    <div className={`bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border ${isOverBudget ? 'border-danger text-danger' : 'border-transparent'}`}>
                        <span className="text-[10px] text-gray-400 block uppercase tracking-wider">Spent</span>
                        <span className={`font-bold text-lg ${isOverBudget ? 'text-red-400' : 'text-white'}`}>₹{total.toFixed(2)}</span>
                    </div>
                     <div className="bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                        <span className="text-[10px] text-gray-400 block uppercase tracking-wider">Remaining</span>
                        <span className="font-bold text-lg">₹{(budget - total).toFixed(2)}</span>
                    </div>
                </div>
            </div>
            <div className="w-full md:w-auto flex gap-3">
                <button
                    onClick={() => setScannerOpen(true)}
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-primary hover:bg-secondary text-white rounded-xl shadow-lg transition-all transform hover:scale-105 font-semibold text-sm"
                >
                    <QrCodeIcon className="h-5 w-5 mr-2" />
                    Scan
                </button>
                 <button
                    onClick={() => setManualAddModalOpen(true)}
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl shadow-lg transition-all transform hover:scale-105 font-semibold text-sm backdrop-blur-sm"
                >
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Manual Add
                </button>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
                 <h3 className="text-xl font-bold text-gray-800 dark:text-white">Product Catalog</h3>
                 <button 
                    onClick={() => setCatalogVisible(!isCatalogVisible)}
                    className="flex items-center space-x-1 text-sm text-primary font-semibold hover:text-secondary transition-colors"
                 >
                    {isCatalogVisible ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    <span>{isCatalogVisible ? 'Hide' : 'Show'}</span>
                 </button>
            </div>
            
            {isCatalogVisible && (
                <>
                    {/* Search and Filters */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm flex flex-col md:flex-row gap-3 items-center">
                        <div className="relative flex-grow w-full">
                             <input 
                                type="text"
                                placeholder="Search by name or barcode..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-4 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary bg-gray-50 dark:bg-gray-900 transition-all text-sm"
                            />
                        </div>
                         <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-full md:w-40 p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary bg-white dark:bg-gray-900 text-sm"
                        >
                            <option value="default">Sort by Default</option>
                            <option value="name-asc">Name (A-Z)</option>
                            <option value="name-desc">Name (Z-A)</option>
                            <option value="price-asc">Price (Low-High)</option>
                            <option value="price-desc">Price (High-Low)</option>
                        </select>
                    </div>
        
                    {/* Category Tabs */}
                    <div className="flex overflow-x-auto pb-1 hide-scrollbar space-x-2">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 rounded-full whitespace-nowrap text-xs font-medium transition-all ${
                                    selectedCategory === cat 
                                    ? 'bg-gray-800 text-white dark:bg-white dark:text-gray-900 shadow-md' 
                                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    
                    {/* Product Grid */}
                    {filteredAndSortedProducts.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                            {filteredAndSortedProducts.map(product => {
                                const cartItem = cart.find(item => item.id === product.id);
                                return (
                                    <ProductCard 
                                        key={product.id} 
                                        product={product} 
                                        cartItem={cartItem}
                                        onAddToCart={handleAddToCart} 
                                        onUpdateQuantity={handleUpdateQuantity}
                                    />
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                            <p className="text-gray-500 dark:text-gray-400 text-lg">No products found.</p>
                            <p className="text-sm text-gray-400">Try adjusting your search or category filter.</p>
                        </div>
                    )}
                </>
            )}
            
             {!isCatalogVisible && (
                <div className="text-center py-8 bg-gray-100 dark:bg-gray-800/50 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700">
                    <p className="text-gray-500 dark:text-gray-400">Catalog is hidden to save space.</p>
                    <button onClick={() => setCatalogVisible(true)} className="mt-2 text-primary font-bold hover:underline">Show Catalog</button>
                </div>
            )}
        </div>
        
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-lg sticky top-4 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">Your Cart</h2>
                  <span className="bg-primary/10 text-primary px-2 py-1 rounded-md text-xs font-semibold">{cart.length} items</span>
              </div>
              
              <BudgetTracker total={total} budget={budget} />
              
              {isOverBudget && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg flex items-start space-x-2" role="alert">
                  <ExclamationTriangleIcon className="h-5 w-5 text-danger flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-danger text-xs">Budget Exceeded!</p>
                    <p className="text-[10px] text-red-600 dark:text-red-300">Over by ₹{(total - budget).toFixed(2)}.</p>
                  </div>
                </div>
              )}
              
              <div className="mt-4 max-h-[40vh] overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                      <ShoppingCartIcon className="h-10 w-10 mb-2 opacity-20" />
                      <p className="text-xs">Your cart is empty.</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <CartItemComponent key={item.id} item={item} onUpdateQuantity={handleUpdateQuantity} />
                  ))
                )}
              </div>
              
              {cart.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
                  <div className="flex justify-between font-bold text-base">
                    <span>Total:</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>
                   {isOverBudget && (
                    <button 
                      onClick={handleGetSuggestions} 
                      className="w-full flex items-center justify-center space-x-2 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-4 rounded-lg transition-colors shadow-sm text-sm"
                    >
                      <LightBulbIcon className="h-4 w-4" />
                      <span>AI Saving Tips</span>
                    </button>
                  )}
                  <button 
                    onClick={handleStartCheckout}
                    className="w-full flex items-center justify-center space-x-2 bg-primary text-white font-bold py-2.5 px-4 rounded-lg hover:bg-secondary transition-colors shadow-md hover:shadow-lg text-sm"
                  >
                     <ReceiptIcon className="h-4 w-4" />
                    <span>Checkout</span>
                  </button>
                  <button 
                    onClick={() => setClearCartModalOpen(true)}
                    className="w-full flex items-center justify-center space-x-2 text-gray-500 hover:text-danger text-xs py-1 transition-colors"
                  >
                    <TrashIcon className="h-3 w-3" />
                    <span>Clear Cart</span>
                  </button>
                </div>
              )}
          </div>
        </div>

        <Modal isOpen={isCheckoutModalOpen} onClose={() => setCheckoutModalOpen(false)} title={getCheckoutModalTitle()}>
          {renderCheckoutContent()}
        </Modal>

        <Modal isOpen={isSuggestionModalOpen} onClose={() => setSuggestionModalOpen(false)} title="Smart Saving Suggestions">
          {isLoadingSuggestion ? (
              <div className="text-center p-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-4 text-gray-600 dark:text-gray-300">Gemini is analyzing your cart...</p>
              </div>
          ) : error ? (
              <p className="text-danger">{error}</p>
          ) : (
              <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{geminiSuggestion}</div>
          )}
        </Modal>
        
        <Modal isOpen={isClearCartModalOpen} onClose={() => setClearCartModalOpen(false)} title="Confirm Clear Cart">
          <p className="text-gray-600 dark:text-gray-300 mb-6">Are you sure you want to permanently remove all items from your cart?</p>
          <div className="flex justify-end space-x-4">
            <button 
              onClick={() => setClearCartModalOpen(false)} 
              className="bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200 font-bold py-2 px-4 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handleClearCart} 
              className="bg-danger text-white font-bold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors shadow-md"
            >
              Yes, Clear It
            </button>
          </div>
        </Modal>

        <Modal isOpen={isScannerOpen} onClose={() => setScannerOpen(false)} title="Scan Barcode">
          <BarcodeScanner onScanSuccess={handleBarcodeScanned} onClose={() => setScannerOpen(false)} />
        </Modal>

        <Modal isOpen={isManualAddModalOpen} onClose={() => setManualAddModalOpen(false)} title="Manual Quick Add">
            <div className="space-y-4">
                 <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input 
                        type="text"
                        autoFocus
                        placeholder="Type product name or barcode..."
                        value={manualSearchTerm}
                        onChange={(e) => setManualSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary bg-gray-50 dark:bg-gray-900"
                    />
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                    {manualAddSearchResults.length > 0 ? (
                        manualAddSearchResults.map(product => (
                            <div key={product.id} className="py-3 flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-800 px-2 rounded-lg">
                                <div>
                                    <p className="font-semibold text-gray-800 dark:text-gray-200">{product.name}</p>
                                    <p className="text-xs text-gray-500 font-mono">{product.id}</p>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <span className="font-bold text-gray-700 dark:text-gray-300">₹{product.price.toFixed(2)}</span>
                                    <button 
                                        onClick={() => handleManualAddProduct(product)}
                                        className="bg-primary text-white p-1.5 rounded-full hover:bg-secondary transition-colors"
                                    >
                                        <PlusIcon className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        manualSearchTerm && <p className="text-center text-gray-500 py-4">No products found.</p>
                    )}
                    {!manualSearchTerm && (
                        <p className="text-center text-gray-400 py-4 text-sm">Start typing to search...</p>
                    )}
                </div>
            </div>
        </Modal>

        {/* Dedicated Printable Bill Section (Hidden on screen, visible on print) */}
        <div id="bill-to-print" className="hidden">
            <div className="max-w-2xl mx-auto p-8 text-black font-sans">
                <div className="text-center mb-8 pb-4 border-b-2 border-gray-800">
                    <h1 className="text-4xl font-bold uppercase tracking-widest mb-2">Smart Budget Shopper</h1>
                    <p className="text-lg tracking-wider text-gray-600">Official Receipt</p>
                </div>
                
                <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
                    <div>
                        <h4 className="font-bold text-gray-500 uppercase text-xs mb-1">Bill To</h4>
                        <p className="font-bold text-lg">{customerDetails.name}</p>
                        <p>{customerDetails.mobile}</p>
                    </div>
                    <div className="text-right">
                        <h4 className="font-bold text-gray-500 uppercase text-xs mb-1">Order Details</h4>
                        <p><span className="font-bold">Order ID:</span> {currentOrderId}</p>
                        <p><span className="font-bold">Date:</span> {billDate}</p>
                        <p><span className="font-bold">Payment:</span> {paymentMethod}</p>
                    </div>
                </div>

                <table className="w-full mb-8">
                    <thead>
                        <tr className="border-b-2 border-gray-800">
                            <th className="text-left py-2 font-bold uppercase text-sm">Item</th>
                            <th className="text-center py-2 font-bold uppercase text-sm">Qty</th>
                            <th className="text-right py-2 font-bold uppercase text-sm">Price</th>
                            <th className="text-right py-2 font-bold uppercase text-sm">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cart.map((item) => (
                            <tr key={item.id} className="border-b border-gray-200">
                                <td className="py-3">{item.name}</td>
                                <td className="text-center py-3">{item.quantity}</td>
                                <td className="text-right py-3">₹{item.price.toFixed(2)}</td>
                                <td className="text-right py-3 font-bold">₹{(item.price * item.quantity).toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="flex justify-end mb-12">
                    <div className="w-1/2">
                        <div className="flex justify-between py-2 border-b border-gray-200">
                            <span>Subtotal</span>
                            <span>₹{total.toFixed(2)}</span>
                        </div>
                         <div className="flex justify-between py-2 border-b-2 border-gray-800 text-2xl font-bold">
                            <span>Total</span>
                            <span>₹{total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <div className="text-center text-gray-500 text-sm mt-12">
                    <p>Thank you for your business!</p>
                    <p>Visit us again soon.</p>
                </div>
            </div>
        </div>
      </div>
    </>
  );
};

export default ShoppingView;
