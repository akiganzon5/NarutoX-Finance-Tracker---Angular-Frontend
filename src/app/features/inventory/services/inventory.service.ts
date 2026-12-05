
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface InventoryProduct {
  productId: string;
  productCode: string;
  productName: string;
  category: string;
  baseUom: string;
  currentStock: number;
  isActive: boolean;
}

export interface InventorySummary {
  totalActiveProducts: number;
  totalRawMaterialProducts: number;
  totalFinishedProducts: number;
  products: InventoryProduct[];
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  constructor(private api: ApiService) {}

  getInventorySummary(): Observable<InventorySummary> {
    return this.api.get<InventorySummary>('inventory/summary');
  }
}
