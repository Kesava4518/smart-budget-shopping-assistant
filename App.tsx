
import React, { useState, useCallback } from 'react';
import { Product, Bill } from './types';
import useLocalStorage from './hooks/useLocalStorage';
import useTheme from './hooks/useTheme';
import Header from './components/Header';
import ShoppingView from './components/ShoppingView';
import AdminView from './components/AdminView';
import LoginView from './components/LoginView';

const initialProducts: Product[] = [
  { id: '9010000001', name: 'Aashirvaad Atta, 5kg', price: 250, quantity: 50, category: 'Staples' },
  { id: '9010000002', name: 'Tata Salt, 1kg', price: 25, quantity: 8, category: 'Staples' },
  { id: '9010000003', name: 'Amul Butter, 500g', price: 260, quantity: 10, category: 'Dairy' },
  { id: '9010000004', name: 'Saffola Gold Oil, 1L', price: 180, quantity: 25, category: 'Staples' },
  { id: '9010000005', name: 'Toor Dal, 1kg', price: 150, quantity: 30, category: 'Staples' },
  { id: '9010000006', name: 'Basmati Rice, 1kg', price: 120, quantity: 40, category: 'Staples' },
  { id: '9010000007', name: 'Parle-G Biscuits, 250g', price: 30, quantity: 100, category: 'Snacks' },
  { id: '9010000008', name: 'Maggi Noodles, 4-pack', price: 56, quantity: 5, category: 'Snacks' },
  { id: '9010000009', name: 'Red Label Tea, 500g', price: 240, quantity: 22, category: 'Beverages' },
  { id: '9010000010', name: 'Bru Coffee, 100g', price: 155, quantity: 15, category: 'Beverages' },
  { id: '9010000011', name: 'Sugar, 1kg', price: 50, quantity: 60, category: 'Staples' },
  { id: '9010000012', name: 'Onion, 1kg', price: 40, quantity: 7, category: 'Vegetables' },
  { id: '9010000013', name: 'Potato, 1kg', price: 35, quantity: 12, category: 'Vegetables' },
  { id: '9010000014', name: 'Tomato, 1kg', price: 60, quantity: 9, category: 'Vegetables' },
  { id: '9010000015', name: 'Amul Milk, 1L', price: 65, quantity: 45, category: 'Dairy' },
  { id: '9010000016', name: 'Britannia Bread', price: 45, quantity: 33, category: 'Bakery' },
  { id: '9010000017', name: 'Lays Chips, Classic', price: 20, quantity: 80, category: 'Snacks' },
  { id: '9010000018', name: 'Kurkure, Masala Munch', price: 20, quantity: 75, category: 'Snacks' },
  { id: '9010000019', name: 'Cadbury Dairy Milk', price: 40, quantity: 150, category: 'Snacks' },
  { id: '9010000020', name: 'MDH Turmeric Powder, 100g', price: 38, quantity: 4, category: 'Spices' },
  { id: '9010000021', name: 'MDH Chilli Powder, 100g', price: 45, quantity: 18, category: 'Spices' },
  { id: '9010000022', name: 'Everest Garam Masala, 100g', price: 70, quantity: 28, category: 'Spices' },
  { id: '9010000023', name: 'Moong Dal, 1kg', price: 160, quantity: 19, category: 'Staples' },
  { id: '9010000024', name: 'Paneer, 200g', price: 90, quantity: 14, category: 'Dairy' },
  { id: '9010000025', name: 'Dahi (Yogurt), 400g', price: 40, quantity: 38, category: 'Dairy' },
  { id: '9010000026', name: 'Good Day Biscuits', price: 35, quantity: 90, category: 'Snacks' },
  { id: '9010000027', name: 'Thums Up, 750ml', price: 40, quantity: 65, category: 'Beverages' },
  { id: '9010000028', name: 'Kissan Tomato Ketchup, 1kg', price: 120, quantity: 23, category: 'Staples' },
  { id: '9010000029', name: 'Ghee, 500ml', price: 300, quantity: 11, category: 'Staples' },
  { id: '9010000030', name: 'Coriander Leaves, bunch', price: 15, quantity: 3, category: 'Vegetables' },
];

type View = 'shopping' | 'admin' | 'login';

const App: React.FC = () => {
  const [view, setView] = useState<View>('shopping');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [products, setProducts] = useLocalStorage<Product[]>('products', initialProducts);
  const [bills, setBills] = useLocalStorage<Bill[]>('bills', []);
  const [theme, toggleTheme] = useTheme();

  const addProduct = useCallback((product: Omit<Product, 'id'>) => {
    setProducts(prev => [...prev, { ...product, id: Date.now().toString() }]);
  }, [setProducts]);

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  }, [setProducts]);

  const deleteProduct = useCallback((productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
  }, [setProducts]);

  const saveBill = useCallback((bill: Bill) => {
    setBills(prev => [bill, ...prev]);
  }, [setBills]);

  const handleSetView = (targetView: 'shopping' | 'admin') => {
    if (targetView === 'admin' && !isAdminAuthenticated) {
      setView('login');
    } else {
      setView(targetView);
    }
  };

  const handleLoginSuccess = () => {
    setIsAdminAuthenticated(true);
    setView('admin');
  };

  const handleLogout = () => {
    setIsAdminAuthenticated(false);
    setView('shopping');
  };
  
  const renderContent = () => {
    switch (view) {
      case 'shopping':
        return <ShoppingView products={products} onSaveBill={saveBill} />;
      case 'admin':
        if (isAdminAuthenticated) {
          return (
            <AdminView 
              products={products}
              bills={bills}
              onAddProduct={addProduct}
              onUpdateProduct={updateProduct}
              onDeleteProduct={deleteProduct}
            />
          );
        }
        // Fallback to login if not authenticated
        setView('login'); 
        return null;
      case 'login':
        return <LoginView onLoginSuccess={handleLoginSuccess} onBackToShop={() => setView('shopping')} />;
      default:
        return <ShoppingView products={products} onSaveBill={saveBill} />;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-800 dark:text-gray-200">
      <Header 
        currentView={view} 
        setView={handleSetView}
        isAdminAuthenticated={isAdminAuthenticated}
        onLogout={handleLogout}
        theme={theme}
        toggleTheme={toggleTheme}
      />
      <main className="p-4 md:p-8">
        {renderContent()}
      </main>
      <footer className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
        <p>Smart Budget Shopping Assistant &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
};

export default App;
