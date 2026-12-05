
export interface CreateProductionItemRequest {
  productId: string;
  quantityUsed: number;
  uomId: string;
}

export interface CreateProductionRequest {
  productionDate: string;
  finishedProductId: string;
  outputQuantity: number;
  outputUomId: string;
  overheadPercentage: number;
  items: CreateProductionItemRequest[];
}

export interface ProductionAllocation {
  lotId: string;
  receivedDate: string;
  quantityConsumed: number;
  unitCostAtConsumption: number;
  totalCost: number;
  sourceCode?: string;
}

export interface ProductionPreviewItem {
  productId: string;
  productCode: string;
  productName: string;
  quantityUsed: number;
  uomAbbreviation: string;
  totalIngredientCost: number;
  availableQuantity: number;
  shortageQuantity: number;
  hasInsufficientStock: boolean;
  allocations: ProductionAllocation[];
}

export interface ProductionPreview {
  finishedProductId: string;
  finishedProductCode: string;
  finishedProductName: string;
  outputQuantity: number;
  outputUomAbbreviation: string;
  totalIngredientCost: number;
  overheadPercentage: number;
  overheadCost: number;
  totalProductionCost: number;
  unitCost: number;
  hasInsufficientStock: boolean;
  items: ProductionPreviewItem[];
}

export interface ProductionItem {
  productionItemId: string;
  productId: string;
  productCode: string;
  productName: string;
  quantityUsed: number;
  uomId: string;
  uomAbbreviation: string;
  totalIngredientCost: number;
  availableQuantity: number;
  shortageQuantity: number;
  hasInsufficientStock: boolean;
  allocations: ProductionAllocation[];
}

export interface ProductionDetails {
  productionId: string;
  productionCode: string;
  productionDate: string;

  finishedProductId: string;
  finishedProductCode: string;
  finishedProductName: string;

  outputQuantity: number;
  outputUomId: string;
  outputUomAbbreviation: string;

  totalIngredientCost: number;
  overheadPercentage: number;
  overheadCost: number;
  totalProductionCost: number;
  unitCost: number;

  hasInsufficientStock: boolean;
  status: string;
  confirmedAt: string | null;
  createdAt: string;

  createdBy: string | null;

  items: ProductionItem[];
}
