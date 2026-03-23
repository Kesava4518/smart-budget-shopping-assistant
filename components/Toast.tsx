import React, { useEffect } from 'react';
import { Product } from '../types';
import { CheckCircleIcon, XMarkIcon } from './icons';

interface ToastProps {
  product: Product;
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ product, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto-dismiss after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="max-w-sm w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg pointer-events-auto ring-1 ring-black dark:ring-gray-700 ring-opacity-5 overflow-hidden animate-slide-in-right">
      <div className="p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <CheckCircleIcon className="h-6 w-6 text-green-400" />
          </div>
          <div className="ml-3 w-0 flex-1 pt-0.5">
            <p className="text-sm font-medium text-gray-900 dark:text-white">Product Added to Cart!</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
              {product.name}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Price: ₹{product.price.toFixed(2)}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {product.id}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0 flex">
            <button onClick={onClose} className="bg-white dark:bg-gray-800 rounded-md inline-flex text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
              <span className="sr-only">Close</span>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Toast;
