
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { ProductionService } from './services/production.service';
import { ProductionDetails } from './models/production.model';

type DatePreset = 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM' | 'ALL_TIME';

@Component({
  selector: 'app-production',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './production.component.html',
  styleUrl: './production.component.scss'
})
export class ProductionComponent implements OnInit {
  productions: ProductionDetails[] = [];

  isLoading = true;
  errorMessage = '';

  datePreset: DatePreset = 'THIS_MONTH';
  dateFrom = '';
  dateTo = '';

  statusFilter = 'ALL';
  productFilter = 'ALL';

  pageSize = 25;
  currentPage = 1;

  constructor(
    private productionService: ProductionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProductions();
  }

  loadProductions(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productionService.getAll().subscribe({
      next: productions => {
        this.productions = productions;
        this.currentPage = 1;
        this.isLoading = false;
      },
      error: error => {
        console.error('Production loading failed:', error);
        this.errorMessage = 'Unable to load production records.';
        this.isLoading = false;
      }
    });
  }

  // DATE RANGE
  private getDateBounds(): { from: Date | null; to: Date | null } {
    const today = new Date();

    if (this.datePreset === 'ALL_TIME') {
      return { from: null, to: null };
    }

    if (this.datePreset === 'CUSTOM') {
      return {
        from: this.dateFrom
          ? new Date(`${this.dateFrom}T00:00:00`)
          : null,
        to: this.dateTo
          ? new Date(`${this.dateTo}T23:59:59.999`)
          : null
      };
    }

    if (this.datePreset === 'LAST_MONTH') {
      return {
        from: new Date(today.getFullYear(), today.getMonth() - 1, 1),
        to: new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59, 999)
      };
    }

    return {
      from: new Date(today.getFullYear(), today.getMonth(), 1),
      to: new Date(
        today.getFullYear(),
        today.getMonth() + 1,
        0,
        23,
        59,
        59,
        999
      )
    };
  }

  get dateRangeLabel(): string {
    switch (this.datePreset) {
      case 'THIS_MONTH':
        return 'This Month';
      case 'LAST_MONTH':
        return 'Last Month';
      case 'CUSTOM':
        return 'Custom Date Range';
      default:
        return 'All Time';
    }
  }

  // FILTERED RECORDS
  get filteredProductions(): ProductionDetails[] {
    const bounds = this.getDateBounds();

    return this.productions.filter(production => {
      const productionDate = new Date(
        `${production.productionDate.substring(0, 10)}T00:00:00`
      );

      if (bounds.from && productionDate < bounds.from) {
        return false;
      }

      if (bounds.to && productionDate > bounds.to) {
        return false;
      }

      if (
        this.statusFilter !== 'ALL' &&
        production.status !== this.statusFilter
      ) {
        return false;
      }

      if (
        this.productFilter !== 'ALL' &&
        production.finishedProductId !== this.productFilter
      ) {
        return false;
      }

      return true;
    });
  }

  // PRODUCT FILTER OPTIONS
  get productOptions(): Array<{
    productId: string;
    productName: string;
  }> {
    const products = new Map<
      string,
      { productId: string; productName: string }
    >();

    this.productions.forEach(production => {
      products.set(production.finishedProductId, {
        productId: production.finishedProductId,
        productName: production.finishedProductName
      });
    });

    return Array.from(products.values()).sort(
      (a, b) => a.productName.localeCompare(b.productName)
    );
  }

  // OVERVIEW
  get totalProductions(): number {
    return this.filteredProductions.length;
  }

  get totalProductionCost(): number {
    return this.filteredProductions.reduce(
      (total, production) =>
        total + (Number(production.totalProductionCost) || 0),
      0
    );
  }

  get draftProductions(): number {
    return this.filteredProductions.filter(
      production => production.status === 'DRAFT'
    ).length;
  }

  get confirmedProductions(): number {
    return this.filteredProductions.filter(
      production => production.status === 'CONFIRMED'
    ).length;
  }

  // PAGINATION
  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredProductions.length / this.pageSize)
    );
  }

  get paginatedProductions(): ProductionDetails[] {
    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredProductions.slice(
      start,
      start + this.pageSize
    );
  }

  get firstRecordNumber(): number {
    return this.filteredProductions.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastRecordNumber(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredProductions.length
    );
  }

  setDatePreset(value: DatePreset): void {
    this.datePreset = value;
    this.currentPage = 1;
  }

  onFilterChange(): void {
    this.currentPage = 1;
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  clearFilters(): void {
    this.datePreset = 'THIS_MONTH';
    this.dateFrom = '';
    this.dateTo = '';
    this.statusFilter = 'ALL';
    this.productFilter = 'ALL';
    this.pageSize = 25;
    this.currentPage = 1;
  }

  // NAVIGATION
  goToInventory(): void {
    this.router.navigate(['/inventory']);
  }

  goToReleases(): void {
    this.router.navigate(['/releases']);
  }

  goToPurchaseReceipts(): void {
    this.router.navigate(['/purchase-receipts']);
  }

  createProduction(): void {
    this.router.navigate(['/production/new']);
  }

  openProduction(productionId: string): void {
    this.router.navigate(['/production', productionId]);
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(Number(amount) || 0);
  }
}
