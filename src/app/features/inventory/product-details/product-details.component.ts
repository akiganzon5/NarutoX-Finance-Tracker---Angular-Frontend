
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { ProductDetailsService } from '../services/product-details.service';
import {
  ProductDetails,
  InventoryHistory,
  InventoryLot
} from '../models/product-details.model';

type HistoryTab = 'PRIMARY' | 'RELEASES';
type DateRange = 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM' | 'ALL_TIME';
type LotStatus = 'ALL' | 'AVAILABLE' | 'CONSUMED';

interface HistoryFilterState {
  dateRange: DateRange;
  customStartDate: string;
  customEndDate: string;
  transactionType: string;
  page: number;
  pageSize: number;
}

interface LotFilterState {
  dateRange: DateRange;
  customStartDate: string;
  customEndDate: string;
  sourceType: string;
  status: LotStatus;
  sortOrder: 'NEWEST' | 'OLDEST';
  page: number;
  pageSize: number;
}

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule
  ],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.scss'
})
export class ProductDetailsComponent implements OnInit {
  product: ProductDetails | null = null;

  history: InventoryHistory[] = [];
  lots: InventoryLot[] = [];

  isLoading = true;
  errorMessage = '';

  isHistoryLoading = false;
  historyErrorMessage = '';

  areLotsLoading = false;
  lotsErrorMessage = '';

  showProductInformation = true;
  showInventoryLots = true;

  selectedTab: HistoryTab = 'PRIMARY';

  // Independent filters and pagination for Stock In and Stock Out.
  historyFilters: Record<HistoryTab, HistoryFilterState> = {
    PRIMARY: {
      dateRange: 'ALL_TIME',
      customStartDate: '',
      customEndDate: '',
      transactionType: 'ALL',
      page: 1,
      pageSize: 10
    },
    RELEASES: {
      dateRange: 'ALL_TIME',
      customStartDate: '',
      customEndDate: '',
      transactionType: 'ALL',
      page: 1,
      pageSize: 10
    }
  };

  // One unified filter and pagination for all inventory lots.
  lotFilter: LotFilterState = {
    dateRange: 'ALL_TIME',
    customStartDate: '',
    customEndDate: '',
    sourceType: 'ALL',
    status: 'ALL',
    sortOrder: 'NEWEST',
    page: 1,
    pageSize: 5
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productDetailsService: ProductDetailsService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const productId = params.get('id');

      if (!productId) {
        this.errorMessage = 'Product ID was not provided.';
        this.isLoading = false;
        return;
      }

      this.loadProduct(productId);
    });
  }

  loadProduct(productId: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productDetailsService.getProductDetails(productId).subscribe({
      next: response => {
        this.product = response;
        this.isLoading = false;

        this.loadHistory(productId);
        this.loadLots(productId);
      },
      error: error => {
        console.error('Product details loading failed:', error);

        this.errorMessage = error.status === 404
          ? 'The requested product could not be found.'
          : 'Unable to load product details. Please try again.';

        this.isLoading = false;
      }
    });
  }

  loadHistory(productId: string): void {
    this.isHistoryLoading = true;
    this.historyErrorMessage = '';

    this.productDetailsService.getProductHistory(productId).subscribe({
      next: response => {
        this.history = response ?? [];
        this.isHistoryLoading = false;
      },
      error: error => {
        console.error('Product history loading failed:', error);

        this.historyErrorMessage =
          'Unable to load transaction history.';

        this.isHistoryLoading = false;
      }
    });
  }

  loadLots(productId: string): void {
    this.areLotsLoading = true;
    this.lotsErrorMessage = '';

    this.productDetailsService.getProductLots(productId).subscribe({
      next: response => {
        this.lots = response ?? [];
        this.areLotsLoading = false;
      },
      error: error => {
        console.error('Product lots loading failed:', error);

        this.lotsErrorMessage =
          'Unable to load inventory lots.';

        this.areLotsLoading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/inventory']);
  }

  editProduct(): void {
    if (!this.product) return;

    this.router.navigate([
      '/inventory',
      this.product.productId,
      'edit'
    ]);
  }

  toggleProductInformation(): void {
    this.showProductInformation = !this.showProductInformation;
  }

  toggleInventoryLots(): void {
    this.showInventoryLots = !this.showInventoryLots;
  }

  get isFinishedProduct(): boolean {
    return this.product?.category === 'FINISHED';
  }

  get isRawMaterial(): boolean {
    return this.product?.category === 'RAW';
  }

  // STOCK STATUS

  get stockStatus(): string {
    if (!this.product || this.product.currentStock <= 0) {
      return 'Out of Stock';
    }

    if (this.product.currentStock <= 3) {
      return 'Low Stock';
    }

    return 'In Stock';
  }

  get stockStatusClass(): string {
    if (!this.product || this.product.currentStock <= 0) {
      return 'out-of-stock';
    }

    if (this.product.currentStock <= 3) {
      return 'low-stock';
    }

    return 'in-stock';
  }

  // TRANSACTION HISTORY

  get primaryHistory(): InventoryHistory[] {
    if (!this.product) return [];

    if (this.product.category === 'FINISHED') {
      // Finished products enter inventory through production.
      return this.history.filter(
        item =>
          item.transactionType === 'PRODUCTION' &&
          item.quantityIn > 0
      );
    }

    // Raw materials enter inventory through purchase receipts.
    return this.history.filter(
      item =>
        item.transactionType === 'PURCHASE_RECEIPT' &&
        item.quantityIn > 0
    );
  }

  get releaseHistory(): InventoryHistory[] {
    // Includes production consumption and releases.
    return this.history.filter(
      item => item.quantityOut > 0
    );
  }

  get displayedHistorySource(): InventoryHistory[] {
    return this.selectedTab === 'PRIMARY'
      ? this.primaryHistory
      : this.releaseHistory;
  }

  get currentHistoryFilter(): HistoryFilterState {
    return this.historyFilters[this.selectedTab];
  }

  get primaryTabLabel(): string {
    return `Stock In (${this.primaryHistory.length})`;
  }

  get secondaryTabLabel(): string {
    return `Stock Out (${this.releaseHistory.length})`;
  }

  get historyTransactionTypeOptions(): { value: string; label: string }[] {
    if (this.selectedTab === 'PRIMARY') {
      if (this.isFinishedProduct) {
        return [
          { value: 'ALL', label: 'All Types' },
          { value: 'PRODUCTION', label: 'Production Output' }
        ];
      }

      return [
        { value: 'ALL', label: 'All Types' },
        { value: 'PURCHASE_RECEIPT', label: 'Purchase Receipt' }
      ];
    }

    return [
      { value: 'ALL', label: 'All Types' },
      { value: 'PRODUCTION', label: 'Production Consumption' },
      { value: 'RELEASE', label: 'Release' }
    ];
  }

  get filteredHistory(): InventoryHistory[] {
    const filter = this.currentHistoryFilter;

    return this.displayedHistorySource
      .filter(item => {
        if (
          filter.transactionType !== 'ALL' &&
          item.transactionType !== filter.transactionType
        ) {
          return false;
        }

        return this.isWithinDateRange(
          item.transactionDate,
          filter
        );
      })
      .sort((a, b) =>
        this.getDateKey(b.transactionDate)
          .localeCompare(this.getDateKey(a.transactionDate))
      );
  }

  get paginatedHistory(): InventoryHistory[] {
    const filter = this.currentHistoryFilter;
    const startIndex = (filter.page - 1) * filter.pageSize;

    return this.filteredHistory.slice(
      startIndex,
      startIndex + filter.pageSize
    );
  }

  get historyTotalPages(): number {
    return Math.max(
      1,
      Math.ceil(
        this.filteredHistory.length /
        this.currentHistoryFilter.pageSize
      )
    );
  }

  get historyStartRecord(): number {
    if (this.filteredHistory.length === 0) return 0;

    return (
      (this.currentHistoryFilter.page - 1) *
      this.currentHistoryFilter.pageSize
    ) + 1;
  }

  get historyEndRecord(): number {
    return Math.min(
      this.currentHistoryFilter.page *
      this.currentHistoryFilter.pageSize,
      this.filteredHistory.length
    );
  }

  updateHistoryDateRange(value: DateRange): void {
    const filter = this.currentHistoryFilter;
    filter.dateRange = value;
    filter.page = 1;
  }

  updateHistoryTransactionType(value: string): void {
    const filter = this.currentHistoryFilter;
    filter.transactionType = value;
    filter.page = 1;
  }

  updateHistoryCustomStartDate(value: string): void {
    const filter = this.currentHistoryFilter;
    filter.customStartDate = value;
    filter.page = 1;
  }

  updateHistoryCustomEndDate(value: string): void {
    const filter = this.currentHistoryFilter;
    filter.customEndDate = value;
    filter.page = 1;
  }

  updateHistoryPageSize(value: number | string): void {
    const filter = this.currentHistoryFilter;
    filter.pageSize = Number(value);
    filter.page = 1;
  }

  setHistoryPage(page: number): void {
    const filter = this.currentHistoryFilter;

    if (page < 1 || page > this.historyTotalPages) return;

    filter.page = page;
  }

  getTransactionLabel(item: InventoryHistory): string {
    switch (item.transactionType) {
      case 'PURCHASE_RECEIPT':
        return 'Purchase Receipt';

      case 'PRODUCTION':
        return item.quantityOut > 0
          ? 'Production Consumption'
          : 'Production Output';

      case 'RELEASE':
        return 'Release';

      default:
        return item.transactionType.replaceAll('_', ' ');
    }
  }

  getQuantityLabel(item: InventoryHistory): string {
    if (item.quantityIn > 0) {
      return `+${item.quantityIn}`;
    }

    if (item.quantityOut > 0) {
      return `-${item.quantityOut}`;
    }

    return '0';
  }

  getQuantityClass(item: InventoryHistory): string {
    if (item.quantityIn > 0) return 'quantity-in';
    if (item.quantityOut > 0) return 'quantity-out';

    return '';
  }

  // INVENTORY LOTS

  get availableLotsCount(): number {
    return this.lots.filter(
      lot => lot.remainingQuantity > 0
    ).length;
  }

  get consumedLotsCount(): number {
    return this.lots.filter(
      lot => lot.remainingQuantity <= 0
    ).length;
  }

  get lotSourceTypeOptions(): { value: string; label: string }[] {
    const sourceTypes = [...new Set(
      this.lots.map(lot => lot.sourceType).filter(Boolean)
    )];

    return [
      { value: 'ALL', label: 'All Sources' },
      ...sourceTypes.map(sourceType => ({
        value: sourceType,
        label: this.getSourceTypeLabel(sourceType)
      }))
    ];
  }

  get filteredLots(): InventoryLot[] {
    const filter = this.lotFilter;

    return this.lots
      .filter(lot => {
        if (
          filter.status === 'AVAILABLE' &&
          lot.remainingQuantity <= 0
        ) {
          return false;
        }

        if (
          filter.status === 'CONSUMED' &&
          lot.remainingQuantity > 0
        ) {
          return false;
        }

        if (
          filter.sourceType !== 'ALL' &&
          lot.sourceType !== filter.sourceType
        ) {
          return false;
        }

        return this.isWithinDateRange(
          lot.receivedDate,
          filter
        );
      })
      .sort((a, b) => {
        const dateComparison = this.getDateKey(a.receivedDate)
          .localeCompare(this.getDateKey(b.receivedDate));

        const comparison = dateComparison !== 0
          ? dateComparison
          : this.getDateKey(a.createdAt)
              .localeCompare(this.getDateKey(b.createdAt));

        return filter.sortOrder === 'NEWEST'
          ? -comparison
          : comparison;
      });
  }

  get paginatedLots(): InventoryLot[] {
    const startIndex =
      (this.lotFilter.page - 1) * this.lotFilter.pageSize;

    return this.filteredLots.slice(
      startIndex,
      startIndex + this.lotFilter.pageSize
    );
  }

  get lotsTotalPages(): number {
    return Math.max(
      1,
      Math.ceil(
        this.filteredLots.length / this.lotFilter.pageSize
      )
    );
  }

  get lotsStartRecord(): number {
    if (this.filteredLots.length === 0) return 0;

    return (
      (this.lotFilter.page - 1) *
      this.lotFilter.pageSize
    ) + 1;
  }

  get lotsEndRecord(): number {
    return Math.min(
      this.lotFilter.page * this.lotFilter.pageSize,
      this.filteredLots.length
    );
  }

  updateLotDateRange(value: DateRange): void {
    this.lotFilter.dateRange = value;
    this.lotFilter.page = 1;
  }

  updateLotCustomStartDate(value: string): void {
    this.lotFilter.customStartDate = value;
    this.lotFilter.page = 1;
  }

  updateLotCustomEndDate(value: string): void {
    this.lotFilter.customEndDate = value;
    this.lotFilter.page = 1;
  }

  updateLotSourceType(value: string): void {
    this.lotFilter.sourceType = value;
    this.lotFilter.page = 1;
  }

  updateLotStatus(value: LotStatus): void {
    this.lotFilter.status = value;
    this.lotFilter.page = 1;
  }

  updateLotSortOrder(value: 'NEWEST' | 'OLDEST'): void {
    this.lotFilter.sortOrder = value;
    this.lotFilter.page = 1;
  }

  updateLotPageSize(value: number | string): void {
    this.lotFilter.pageSize = Number(value);
    this.lotFilter.page = 1;
  }

  setLotPage(page: number): void {
    if (page < 1 || page > this.lotsTotalPages) return;

    this.lotFilter.page = page;
  }

  getLotStatus(lot: InventoryLot): string {
    return lot.remainingQuantity > 0
      ? 'Available'
      : 'Fully Consumed';
  }

  getLotStatusClass(lot: InventoryLot): string {
    return lot.remainingQuantity > 0
      ? 'available-status'
      : 'consumed-status';
  }

  getSourceTypeLabel(sourceType: string): string {
    switch (sourceType) {
      case 'PURCHASE_RECEIPT':
        return 'Purchase Receipt';

      case 'PRODUCTION':
        return 'Production';

      default:
        return sourceType.replaceAll('_', ' ');
    }
  }

  // DATE FILTER HELPERS

  private isWithinDateRange(
    dateValue: string,
    filter: {
      dateRange: DateRange;
      customStartDate: string;
      customEndDate: string;
    }
  ): boolean {
    const dateKey = this.getDateKey(dateValue);

    if (!dateKey) return false;

    if (filter.dateRange === 'ALL_TIME') {
      return true;
    }

    if (filter.dateRange === 'CUSTOM') {
      if (
        filter.customStartDate &&
        dateKey < filter.customStartDate
      ) {
        return false;
      }

      if (
        filter.customEndDate &&
        dateKey > filter.customEndDate
      ) {
        return false;
      }

      return true;
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    let startDate: Date;
    let endDate: Date;

    if (filter.dateRange === 'THIS_MONTH') {
      startDate = new Date(currentYear, currentMonth, 1);
      endDate = new Date(currentYear, currentMonth + 1, 0);
    } else {
      startDate = new Date(currentYear, currentMonth - 1, 1);
      endDate = new Date(currentYear, currentMonth, 0);
    }

    const startKey = this.formatDateKey(startDate);
    const endKey = this.formatDateKey(endDate);

    return dateKey >= startKey && dateKey <= endKey;
  }

  private getDateKey(value: string | null | undefined): string {
    if (!value) return '';

    // Preserve ISO date values without timezone conversion.
    const isoMatch = value.match(/^\d{4}-\d{2}-\d{2}/);

    if (isoMatch) {
      return isoMatch[0];
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return this.formatDateKey(date);
  }

  private formatDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  selectTab(tab: HistoryTab): void {
    this.selectedTab = tab;
  }
}
