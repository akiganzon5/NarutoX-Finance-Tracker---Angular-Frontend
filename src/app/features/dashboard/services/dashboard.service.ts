import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import { InventorySummary } from '../models/inventory-summary.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  constructor(private api: ApiService) {}

  getInventorySummary(): Observable<InventorySummary> {
    return this.api.get<InventorySummary>('inventory/summary');
  }
}