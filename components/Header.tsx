import React from 'react';
import { ShoppingCartIcon, WrenchScrewdriverIcon, ArrowRightOnRectangleIcon, SunIcon, MoonIcon } from './icons';

interface HeaderProps {
  currentView: 'shopping' | 'admin' | 'login';
  setView: (view: 'shopping' | 'admin') => void;
  isAdminAuthenticated: boolean;
  onLogout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, setView, isAdminAuthenticated, onLogout, theme, toggleTheme }) => {
  const activeClasses = 'bg-primary text-white';
  const inactiveClasses = 'bg-white text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600';

  return (
    <header className="bg-white dark:bg-gray-800 shadow-md">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <ShoppingCartIcon className="h-8 w-8 text-primary" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100">
            Smart Budget Shopper
          </h1>
        </div>
        <div className="flex items-center space-x-2">
            <button
                onClick={toggleTheme}
                className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                aria-label="Toggle theme"
            >
                {theme === 'light' ? <MoonIcon className="h-6 w-6" /> : <SunIcon className="h-6 w-6" />}
            </button>
            <div className="flex items-center p-1 bg-gray-200 dark:bg-gray-900 rounded-full">
            <button
                onClick={() => setView('shopping')}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-300 flex items-center space-x-2 ${
                currentView === 'shopping' ? activeClasses : inactiveClasses
                }`}
            >
                <ShoppingCartIcon className="h-5 w-5" />
                <span>Shop</span>
            </button>
            <button
                onClick={() => setView('admin')}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-300 flex items-center space-x-2 ${
                (currentView === 'admin' || currentView === 'login') ? activeClasses : inactiveClasses
                }`}
            >
                <WrenchScrewdriverIcon className="h-5 w-5" />
                <span>Admin</span>
            </button>
            </div>
            {isAdminAuthenticated && (
                 <button
                    onClick={onLogout}
                    className="px-3 py-2 rounded-full text-sm font-semibold transition-colors duration-300 flex items-center space-x-2 bg-red-100 text-danger hover:bg-danger hover:text-white dark:bg-red-900/50 dark:hover:bg-danger"
                 >
                    <ArrowRightOnRectangleIcon className="h-5 w-5" />
                 </button>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;
