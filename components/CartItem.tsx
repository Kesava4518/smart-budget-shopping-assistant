import React from 'react';
import { CartItem } from '../types';
import { PlusIcon, MinusIcon } from './icons';

interface CartItemProps {
  item: CartItem;
  onUpdateQuantity: (productId: string, newQuantity: number) => void;
}

const CartItemComponent: React.FC<CartItemProps> = ({ item, onUpdateQuantity }) => {
  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuantity = parseInt(e.target.value, 10);
    // If the input is cleared or an invalid number is typed, it results in NaN.
    // We'll pass 0 to the parent, which will handle removing the item.
    onUpdateQuantity(item.id, isNaN(newQuantity) ? 0 : newQuantity);
  };

  return (
    <div className="bg-white dark:bg-gray-800/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex justify-between items-start mb-2">
        <p className="font-semibold text-gray-800 dark:text-gray-100 pr-2" title={item.name}>{item.name}</p>
        <p className="font-bold text-lg text-primary flex-shrink-0">₹{(item.price * item.quantity).toFixed(2)}</p>
      </div>
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">₹{item.price.toFixed(2)} ea.</p>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
            className="bg-gray-200 dark:bg-gray-700 rounded-full p-1 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            aria-label={`Decrease quantity of ${item.name}`}
          >
            <MinusIcon className="h-4 w-4" />
          </button>
          <input
            type="number"
            value={item.quantity}
            onChange={handleQuantityChange}
            className="font-bold w-10 text-center bg-transparent border border-gray-300 dark:border-gray-600 rounded-md py-0.5 focus:ring-1 focus:ring-primary focus:border-primary appearance-none [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            min="0"
            aria-label={`Quantity for ${item.name}`}
          />
          <button
            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
            className="bg-gray-200 dark:bg-gray-700 rounded-full p-1 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            aria-label={`Increase quantity of ${item.name}`}
          >
            <PlusIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(CartItemComponent);