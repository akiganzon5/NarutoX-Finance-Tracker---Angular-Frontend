export interface PurchaseReceiptListItem {
  prId: string;
  prCode: string;
  prDate: string;
  supplierName: string | null;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface PurchaseReceiptItem {
  prItemId: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  uomId: string;
  uomAbbreviation: string;
  pricePerUnit: number;
  totalPrice: number;
}

export interface PurchaseReceiptDetails {
  prId: string;
  prCode: string;
  prDate: string;
  supplierName: string | null;
  totalAmount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  createdBy: string | null;
  items: PurchaseReceiptItem[];
}

export interface CreatePurchaseReceiptItemRequest {
  productId: string;
  quantity: number;
  uomId: string;
  pricePerUnit: number;
}

export interface CreatePurchaseReceiptRequest {
  prDate: string;
  supplierName: string;
  items: CreatePurchaseReceiptItemRequest[];
}