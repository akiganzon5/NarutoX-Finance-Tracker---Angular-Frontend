
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import { ProductDetails } from '../models/product-details.model';

export interface UnitOfMeasureOption {
  uomId: string;
  uomName: string;
  abbreviation: string;
}

export interface CreateProductRequest {
  productName: string;
  category: 'RAW' | 'FINISHED';
  baseUomId: string;
  piecesPerBox: number | null;
  weightPerPiece: number | null;
  weightUomId: string | null;
}

export interface UpdateProductRequest {
  productName: string;
  piecesPerBox: number | null;
  weightPerPiece: number | null;
  weightUomId: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ProductFormService {
  constructor(private api: ApiService) {}

  getUnitsOfMeasure(): Observable<UnitOfMeasureOption[]> {
    return this.api.get<UnitOfMeasureOption[]>('unitofmeasure');
  }

  getProduct(productId: string): Observable<ProductDetails> {
    return this.api.get<ProductDetails>(`product/${productId}`);
  }

  createProduct(
    request: CreateProductRequest
  ): Observable<ProductDetails> {
    return this.api.post<ProductDetails>('product', request);
  }

  updateProduct(
    productId: string,
    request: UpdateProductRequest
  ): Observable<void> {
    return this.api.put<void>(`product/${productId}`, request);
  }
}
