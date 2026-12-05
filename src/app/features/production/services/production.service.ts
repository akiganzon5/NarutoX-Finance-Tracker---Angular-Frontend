
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  CreateProductionRequest,
  ProductionDetails,
  ProductionPreview
} from '../models/production.model';

@Injectable({ providedIn: 'root' })
export class ProductionService {
  constructor(private api: ApiService) {}

  getAll(): Observable<ProductionDetails[]> {
    return this.api.get<ProductionDetails[]>('production');
  }

  getById(id: string): Observable<ProductionDetails> {
    return this.api.get<ProductionDetails>(`production/${id}`);
  }

  preview(request: CreateProductionRequest): Observable<ProductionPreview> {
    return this.api.post<ProductionPreview>('production/preview', request);
  }

  create(request: CreateProductionRequest): Observable<ProductionDetails> {
    return this.api.post<ProductionDetails>('production', request);
  }

  updateDraft(
    id: string,
    request: CreateProductionRequest
  ): Observable<ProductionDetails> {
    return this.api.put<ProductionDetails>(`production/${id}`, request);
  }

  deleteDraft(id: string): Observable<void> {
    return this.api.delete<void>(`production/${id}`);
  }

  confirm(id: string): Observable<ProductionDetails> {
    return this.api.post<ProductionDetails>(`production/${id}/confirm`, {});
  }
}
