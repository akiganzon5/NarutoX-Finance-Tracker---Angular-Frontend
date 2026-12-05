import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { DashboardService } from './services/dashboard.service';
import { InventorySummary } from './models/inventory-summary.model';
import { ProductList } from './models/product-list.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  summary: InventorySummary | null = null;

  isLoading = true;
  errorMessage = '';

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.dashboardService.getInventorySummary().subscribe({
      next: (response) => {
        this.summary = response;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Dashboard loading failed:', error);

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Unable to load dashboard data. Please try again.';

        this.isLoading = false;
      }
    });
  }

  get rawMaterials(): ProductList[] {
    return (this.summary?.products ?? [])
      .filter(product =>
        product.isActive && product.category === 'RAW'
      );
  }

  get finishedProducts(): ProductList[] {
    return (this.summary?.products ?? [])
      .filter(product =>
        product.isActive && product.category === 'FINISHED'
      );
  }

  get outOfStockCount(): number {
    return this.finishedProducts.filter(
      product => product.currentStock <= 0
    ).length;
  }

  get recentProducts(): ProductList[] {
    return (this.summary?.products ?? [])
      .filter(product => product.isActive)
      .slice(0, 5);
  }
}