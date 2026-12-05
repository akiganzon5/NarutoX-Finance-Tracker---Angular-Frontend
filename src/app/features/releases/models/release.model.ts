
export interface ReleaseListProduct {
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  uomAbbreviation: string;
  totalCost: number;
}

export interface ReleaseListItem {
  releaseId: string;
  releaseCode: string;
  releaseDate: string;
  destination: string;
  paymentStatus: string;
  createdAt: string;
  totalItems: number;
  totalCost: number;
  items: ReleaseListProduct[];
}

export interface CreateReleaseItemRequest {
  productId: string;
  quantity: number;
  uomId: string;
}

export interface CreateReleaseRequest {
  releaseDate: string;
  destination: string;
  paymentStatus: string;
  items: CreateReleaseItemRequest[];
}

export interface UpdateReleasePaymentStatusRequest {
  paymentStatus: string;
}

export interface ReleaseAllocation {
  lotId: string;
  sourceCode: string;
  receivedDate: string;
  quantityConsumed: number;
  unitCostAtConsumption: number;
  totalCost: number;
}

export interface ReleasePreviewItem {
  productId: string;
  productCode: string;
  productName: string;
  lineNumber: number;
  quantity: number;
  uomAbbreviation: string;
  totalCost: number;
  allocations: ReleaseAllocation[];
}

export interface ReleasePreview {
  destination: string;
  releaseDate: string;
  totalQuantity: number;
  totalCost: number;
  items: ReleasePreviewItem[];
}

export interface ReleaseDetailsItem {
  releaseItemId: string;
  lineNumber: number;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  uomId: string;
  uomAbbreviation: string;
  allocations: ReleaseAllocation[];
}

export interface ReleaseDetails {
  releaseId: string;
  releaseCode: string;
  releaseDate: string;
  destination: string;
  paymentStatus: string;
  createdAt: string;
  createdBy: string | null;
  items: ReleaseDetailsItem[];
}
