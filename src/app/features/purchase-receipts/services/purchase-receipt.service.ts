
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  CreatePurchaseReceiptRequest,
  PurchaseReceiptDetails,
  PurchaseReceiptListItem
} from '../models/purchase-receipt.model';

@Injectable({
  providedIn: 'root'
})
export class PurchaseReceiptService {
  constructor(private api: ApiService) {}

  getAll(): Observable<PurchaseReceiptListItem[]> {
    return this.api.get<PurchaseReceiptListItem[]>('purchasereceipt');
  }

  getById(id: string): Observable<PurchaseReceiptDetails> {
    return this.api.get<PurchaseReceiptDetails>(`purchasereceipt/${id}`);
  }

  createDraft(
    request: CreatePurchaseReceiptRequest
  ): Observable<PurchaseReceiptDetails> {
    return this.api.post<PurchaseReceiptDetails>(
      'purchasereceipt',
      request
    );
  }

  updateDraft(
    id: string,
    request: CreatePurchaseReceiptRequest
  ): Observable<PurchaseReceiptDetails> {
    return this.api.put<PurchaseReceiptDetails>(
      `purchasereceipt/${id}`,
      request
    );
  }

  deleteDraft(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(
      `purchasereceipt/${id}`
    );
  }

  confirm(id: string): Observable<PurchaseReceiptDetails> {
    return this.api.post<PurchaseReceiptDetails>(
      `purchasereceipt/${id}/confirm`,
      {}
    );
  }
}
