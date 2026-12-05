export interface ProductDetails {
  productId: string;
  productCode: string;
  productName: string;
  category: string;

  baseUomId: string;
  baseUomName: string;
  baseUomAbbreviation: string;

  piecesPerBox: number | null;
  weightPerPiece: number | null;
  weightUomId: string | null;
  weightUomAbbreviation: string | null;

  currentStock: number;
  isActive: boolean;

  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
}

export interface InventoryHistory {
  transactionDate: string;
  transactionType: string;
  referenceCode: string;
  quantityIn: number;
  quantityOut: number;
  unitCost: number;
  totalCost: number;
}

export interface InventoryLot {
  lotId: string;
  sourceType: string;
  sourceCode: string;
  receivedDate: string;
  quantityReceived: number;
  remainingQuantity: number;
  unitCost: number;
  createdAt: string;
}
