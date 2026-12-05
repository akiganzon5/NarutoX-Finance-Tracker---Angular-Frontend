
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { ReleaseService } from './services/release.service';
import { ReleaseListItem } from './models/release.model';

import { ProductionService } from '../production/services/production.service';
import { ProductionDetails } from '../production/models/production.model';

type StockOutEntryType = 'RELEASE' | 'PRODUCTION';
type DateFilterType = 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM' | 'ALL_TIME';

interface StockOutEntry {
  entryType: StockOutEntryType;
  referenceId: string;
  referenceCode: string;
  transactionDate: string;
  createdAt: string;
  destination: string;
  paymentStatus: string;
  productNames: string[];
  productCodes: string[];
  quantity: number | null;
  uomAbbreviation: string;
  totalCost: number;
  totalItems: number;
}

interface DestinationAnalytics {
  destination: string;
  totalCost: number;
  transactionCount: number;
  mostReleasedProduct: string;
  mostReleasedCount: number;
}

@Component({
  selector: 'app-releases',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './releases.component.html',
  styleUrl: './releases.component.scss'
})
export class ReleasesComponent implements OnInit {
  entries: StockOutEntry[] = [];

  // Date filters
  selectedDateFilter: DateFilterType = 'THIS_MONTH';
  customDateFrom = '';
  customDateTo = '';

  // History filters
  selectedDestination = 'ALL';
  selectedPaymentStatus = 'ALL';
  selectedRecordType = 'ALL';

  // Pagination
  pageSize = 25;
  currentPage = 1;

  isLoading = false;
  errorMessage = '';

  readonly pageSizeOptions = [25, 50, 100];

  readonly analyticsDestinations = [
    'MAKATI',
    'MANILA',
    'FAMILY',
    'PRODUCTION'
  ];

  constructor(
    private releaseService: ReleaseService,
    private productionService: ProductionService,
    public router: Router
  ) {}

  ngOnInit(): void {
    this.loadEntries();
  }

  private getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getMonthStart(offset = 0): string {
    const now = new Date();

    return this.getLocalDateString(
      new Date(now.getFullYear(), now.getMonth() + offset, 1)
    );
  }

  private getMonthEnd(offset = 0): string {
    const now = new Date();

    return this.getLocalDateString(
      new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
    );
  }

  get dateFilterLabel(): string {
    switch (this.selectedDateFilter) {
      case 'THIS_MONTH':
        return 'This Month';
      case 'LAST_MONTH':
        return 'Last Month';
      case 'CUSTOM':
        return 'Custom Range';
      case 'ALL_TIME':
        return 'All Time';
      default:
        return 'This Month';
    }
  }

  get dateRangeLabel(): string {
    const range = this.getSelectedDateRange();

    if (!range.from && !range.to) {
      return 'All transaction dates';
    }

    if (range.from && range.to) {
      return `${this.formatDate(range.from)} – ${this.formatDate(range.to)}`;
    }

    if (range.from) {
      return `From ${this.formatDate(range.from)}`;
    }

    return `Until ${this.formatDate(range.to!)}`;
  }

  private formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
      'en-PH',
      {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }
    );
  }

  private getSelectedDateRange(): {
    from: string | null;
    to: string | null;
  } {
    switch (this.selectedDateFilter) {
      case 'THIS_MONTH':
        return {
          from: this.getMonthStart(),
          to: this.getMonthEnd()
        };

      case 'LAST_MONTH':
        return {
          from: this.getMonthStart(-1),
          to: this.getMonthEnd(-1)
        };

      case 'CUSTOM':
        return {
          from: this.customDateFrom || null,
          to: this.customDateTo || null
        };

      case 'ALL_TIME':
      default:
        return {
          from: null,
          to: null
        };
    }
  }

  onDateFilterChanged(): void {
    this.currentPage = 1;
  }

  onCustomDateChanged(): void {
    this.selectedDateFilter = 'CUSTOM';
    this.currentPage = 1;
  }

  onFilterChanged(): void {
    this.currentPage = 1;
  }

  onPageSizeChanged(): void {
    this.currentPage = 1;
  }

  clearFilters(): void {
    this.selectedDateFilter = 'THIS_MONTH';
    this.customDateFrom = '';
    this.customDateTo = '';

    this.selectedDestination = 'ALL';
    this.selectedPaymentStatus = 'ALL';
    this.selectedRecordType = 'ALL';

    this.currentPage = 1;
  }

  loadEntries(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      releases: this.releaseService.getAll(),
      productions: this.productionService.getAll()
    }).pipe(
      map(({ releases, productions }) => [
        ...this.mapReleases(releases),
        ...this.mapProductionConsumption(productions)
      ].sort((a, b) => {
        const dateDifference =
          b.transactionDate.localeCompare(a.transactionDate);

        if (dateDifference !== 0) {
          return dateDifference;
        }

        return b.createdAt.localeCompare(a.createdAt);
      })),
      catchError(error => {
        this.errorMessage =
          error?.error?.message ||
          'Unable to load stock-out records. Please refresh.';

        return of(null);
      })
    ).subscribe(result => {
      if (result) {
        this.entries = result;
      }

      this.isLoading = false;
    });
  }

  private mapReleases(releases: ReleaseListItem[]): StockOutEntry[] {
    return releases.map(release => {
      const items = release.items ?? [];
      const singleItem = items.length === 1 ? items[0] : null;

      return {
        entryType: 'RELEASE',
        referenceId: release.releaseId,
        referenceCode: release.releaseCode,
        transactionDate: release.releaseDate,
        createdAt: release.createdAt,
        destination: release.destination,
        paymentStatus: release.paymentStatus,
        productNames: items.map(item => item.productName),
        productCodes: items.map(item => item.productCode),
        quantity: singleItem?.quantity ?? null,
        uomAbbreviation: singleItem?.uomAbbreviation ?? '',
        totalCost: release.totalCost,
        totalItems: release.totalItems
      };
    });
  }

  private mapProductionConsumption(
    productions: ProductionDetails[]
  ): StockOutEntry[] {
    return productions
      .filter(production =>
        (production.status ?? '').toUpperCase() === 'CONFIRMED'
      )
      .map(production => {
        const items = production.items ?? [];
        const singleItem = items.length === 1 ? items[0] : null;

        return {
          entryType: 'PRODUCTION',
          referenceId: production.productionId,
          referenceCode: production.productionCode,
          transactionDate: production.productionDate,
          createdAt: production.createdAt,
          destination: 'PRODUCTION',
          paymentStatus: 'PAID',
          productNames: items.map(item => item.productName),
          productCodes: items.map(item => item.productCode),
          quantity: singleItem?.quantityUsed ?? null,
          uomAbbreviation: singleItem?.uomAbbreviation ?? '',
          totalCost: production.totalIngredientCost,
          totalItems: items.length
        };
      });
  }

  // Apply all selected filters before pagination.
  get filteredEntries(): StockOutEntry[] {
    const range = this.getSelectedDateRange();

    return this.entries.filter(entry => {
      const entryDate = entry.transactionDate?.substring(0, 10) ?? '';

      const matchesDate =
        (!range.from || entryDate >= range.from) &&
        (!range.to || entryDate <= range.to);

      const matchesDestination =
        this.selectedDestination === 'ALL' ||
        entry.destination === this.selectedDestination;

      const matchesPayment =
        this.selectedPaymentStatus === 'ALL' ||
        entry.paymentStatus.toUpperCase() === this.selectedPaymentStatus;

      const matchesRecordType =
        this.selectedRecordType === 'ALL' ||
        entry.entryType === this.selectedRecordType;

      return (
        matchesDate &&
        matchesDestination &&
        matchesPayment &&
        matchesRecordType
      );
    });
  }

  // Pagination is applied only after filtering.
  get paginatedEntries(): StockOutEntry[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;

    return this.filteredEntries.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  get totalFilteredRecords(): number {
    return this.filteredEntries.length;
  }

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.totalFilteredRecords / this.pageSize)
    );
  }

  get startRecord(): number {
    return this.totalFilteredRecords === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get endRecord(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.totalFilteredRecords
    );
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

  get analyticsEntries(): StockOutEntry[] {
    return this.filteredEntries;
  }

  get analytics(): DestinationAnalytics[] {
    return this.analyticsDestinations.map(destination => {
      const destinationEntries = this.analyticsEntries.filter(
        entry => entry.destination === destination
      );

      const productCounts = new Map<string, number>();

      for (const entry of destinationEntries) {
        for (const productName of entry.productNames) {
          productCounts.set(
            productName,
            (productCounts.get(productName) ?? 0) + 1
          );
        }
      }

      const mostReleased = [...productCounts.entries()]
        .sort((a, b) => b[1] - a[1])[0];

      return {
        destination,
        totalCost: destinationEntries.reduce(
          (total, entry) => total + entry.totalCost,
          0
        ),
        transactionCount: destinationEntries.length,
        mostReleasedProduct: mostReleased?.[0] ?? '—',
        mostReleasedCount: mostReleased?.[1] ?? 0
      };
    });
  }

  get totalTransactions(): number {
    return this.entries.length;
  }

  get totalProductLines(): number {
    return this.entries.reduce(
      (total, entry) => total + entry.totalItems,
      0
    );
  }

  createRelease(): void {
    this.router.navigate(['/releases/new']);
  }

  openEntry(entry: StockOutEntry): void {
    if (entry.entryType === 'PRODUCTION') {
      this.router.navigate(['/production', entry.referenceId]);
    } else {
      this.router.navigate(['/releases', entry.referenceId]);
    }
  }

  refresh(): void {
    this.loadEntries();
  }
}
