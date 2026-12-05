
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import {
  ProductDetails,
  InventoryHistory,
  InventoryLot
} from '../models/product-details.model';

@Injectable({
  providedIn: 'root'
})
export class ProductDetailsService {
  constructor(private api: ApiService) {}

  getProductDetails(productId: string): Observable<ProductDetails> {
    return this.api.get<ProductDetails>(`product/${productId}`);
  }

  getProductHistory(productId: string): Observable<InventoryHistory[]> {
    return this.api.get<InventoryHistory[]>(
      `inventory/products/${productId}/history`
    );
  }

  getProductLots(productId: string): Observable<InventoryLot[]> {
    return this.api.get<InventoryLot[]>(
      `inventory/products/${productId}/lots`
    );
  }
}
