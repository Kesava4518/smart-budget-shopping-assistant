import React from 'react';
import { Product, CartItem } from '../types';
import { PlusIcon, MinusIcon } from './icons';

interface ProductCardProps {
  product: Product;
  cartItem?: CartItem;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, cartItem, onAddToCart, onUpdateQuantity }) => {
  const currentQuantity = cartItem ? cartItem.quantity : 0;

  const handleIncrement = () => {
    if (currentQuantity === 0) {
      onAddToCart(product);
    } else {
      onUpdateQuantity(product.id, currentQuantity + 1);
    }
  };

  const handleDecrement = () => {
    if (currentQuantity > 0) {
      onUpdateQuantity(product.id, currentQuantity - 1);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:border-primary/30 dark:hover:border-primary/30 transition-all duration-300 overflow-hidden group">
      
      {/* Top Section */}
      <div className="p-3 flex-grow flex flex-col relative">
        <div className="flex justify-between items-start mb-2">
           <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {product.category || 'General'}
           </span>
           {currentQuantity > 0 && (
               <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
               </span>
           )}
        </div>
        
        <h3 className="font-bold text-gray-900 dark:text-white text-sm leading-snug line-clamp-2 mb-1" title={product.name}>
          {product.name}
        </h3>
        <p className="text-[10px] text-gray-400 font-mono truncate opacity-70 group-hover:opacity-100 transition-opacity">
           {product.id}
        </p>
      </div>

      {/* Bottom Action Section */}
      <div className="px-3 pb-3 pt-0 mt-auto">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
             <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium uppercase">Price</span>
             <span className="text-lg font-extrabold text-primary">₹{product.price.toFixed(2)}</span>
          </div>

          {currentQuantity === 0 ? (
            <button
              onClick={() => onAddToCart(product)}
              className="h-9 w-9 flex items-center justify-center bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg shadow-md hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white transition-all transform hover:scale-105 active:scale-95"
              aria-label={`Add ${product.name} to cart`}
            >
              <PlusIcon className="h-5 w-5" />
            </button>
          ) : (
            <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5 h-9 shadow-inner border border-gray-200 dark:border-gray-600">
              <button
                onClick={handleDecrement}
                className="w-8 h-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-600 rounded-md transition-colors"
                aria-label="Decrease quantity"
              >
                <MinusIcon className="h-3 w-3" />
              </button>
              <span className="w-6 text-center font-bold text-sm text-gray-900 dark:text-white">
                {currentQuantity}
              </span>
              <button
                onClick={handleIncrement}
                className="w-8 h-full flex items-center justify-center text-white bg-primary rounded-md hover:bg-secondary transition-colors shadow-sm"
                aria-label="Increase quantity"
              >
                <PlusIcon className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(ProductCard);