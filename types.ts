
export interface Product {
  id: string; // Barcode
  name: string;
  price: number;
  quantity: number;
  category: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Bill {
  id: string;
  date: string; // ISO string
  customerName: string;
  customerMobile: string;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: string;
}
