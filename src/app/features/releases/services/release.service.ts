
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';

import {
  CreateReleaseRequest,
  ReleaseDetails,
  ReleaseListItem,
  ReleasePreview,
  UpdateReleasePaymentStatusRequest
} from '../models/release.model';

@Injectable({
  providedIn: 'root'
})
export class ReleaseService {

  constructor(private api: ApiService) {}

  getAll(): Observable<ReleaseListItem[]> {
    return this.api.get<ReleaseListItem[]>('release');
  }

  getById(id: string): Observable<ReleaseDetails> {
    return this.api.get<ReleaseDetails>(`release/${id}`);
  }

  preview(request: CreateReleaseRequest): Observable<ReleasePreview> {
    return this.api.post<ReleasePreview>('release/preview', request);
  }

  create(request: CreateReleaseRequest): Observable<ReleaseDetails> {
    return this.api.post<ReleaseDetails>('release', request);
  }

  updatePaymentStatus(
    id: string,
    request: UpdateReleasePaymentStatusRequest
  ): Observable<ReleaseDetails> {
    return this.api.patch<ReleaseDetails>(
      `release/${id}/payment-status`,
      request
    );
  }
}
