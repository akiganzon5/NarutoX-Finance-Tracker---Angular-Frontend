
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

import { PurchaseReceiptService } from './services/purchase-receipt.service';
import { PurchaseReceiptListItem } from './models/purchase-receipt.model';

type DatePreset = 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM' | 'ALL_TIME';

@Component({
  selector: 'app-purchase-receipts',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule],
  templateUrl: './purchase-receipts.component.html',
  styleUrl: './purchase-receipts.component.scss'
})
export class PurchaseReceiptsComponent implements OnInit {
  receipts: PurchaseReceiptListItem[] = [];

  searchTerm = '';
  selectedStatus = 'ALL';
  selectedSupplier = 'ALL';

  datePreset: DatePreset = 'THIS_MONTH';
  customStartDate = '';
  customEndDate = '';

  currentPage = 1;
  pageSize = 25;

  isLoading = true;
  errorMessage = '';

  constructor(
    private receiptService: PurchaseReceiptService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadReceipts();
  }

  loadReceipts(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.receiptService.getAll().subscribe({
      next: receipts => {
        this.receipts = receipts ?? [];
        this.isLoading = false;
        this.currentPage = 1;
      },
      error: error => {
        console.error('Purchase Receipts loading failed:', error);
        this.errorMessage =
          'Unable to load Purchase Receipts. Please try again.';
        this.isLoading = false;
      }
    });
  }

  // -----------------------------
  // Supplier Options
  // -----------------------------

  get supplierOptions(): string[] {
    return [...new Set(
      this.receipts
        .map(receipt => receipt.supplierName?.trim())
        .filter((supplier): supplier is string => !!supplier)
    )].sort((a, b) => a.localeCompare(b));
  }

  // -----------------------------
  // Date Range
  // -----------------------------

  get dateRangeLabel(): string {
    switch (this.datePreset) {
      case 'THIS_MONTH':
        return 'This Month';
      case 'LAST_MONTH':
        return 'Last Month';
      case 'CUSTOM':
        return 'Custom Range';
      default:
        return 'All Time';
    }
  }

  private getDateRange(): { start: string; end: string } | null {
    const today = new Date();

    if (this.datePreset === 'ALL_TIME') {
      return null;
    }

    if (this.datePreset === 'CUSTOM') {
      if (!this.customStartDate && !this.customEndDate) {
        return null;
      }

      return {
        start: this.customStartDate || '0001-01-01',
        end: this.customEndDate || '9999-12-31'
      };
    }

    if (this.datePreset === 'THIS_MONTH') {
      return {
        start: this.toDateString(
          new Date(today.getFullYear(), today.getMonth(), 1)
        ),
        end: this.toDateString(
          new Date(today.getFullYear(), today.getMonth() + 1, 0)
        )
      };
    }

    return {
      start: this.toDateString(
        new Date(today.getFullYear(), today.getMonth() - 1, 1)
      ),
      end: this.toDateString(
        new Date(today.getFullYear(), today.getMonth(), 0)
      )
    };
  }

  private toDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // -----------------------------
  // Filtering
  // -----------------------------

  get filteredReceipts(): PurchaseReceiptListItem[] {
    const search = this.searchTerm.trim().toLowerCase();
    const dateRange = this.getDateRange();

    return this.receipts.filter(receipt => {
      const matchesSearch =
        !search ||
        receipt.prCode.toLowerCase().includes(search) ||
        (receipt.supplierName ?? '').toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        receipt.status.toUpperCase() === this.selectedStatus;

      const matchesSupplier =
        this.selectedSupplier === 'ALL' ||
        (receipt.supplierName ?? '').trim() === this.selectedSupplier;

      const matchesDate =
        !dateRange ||
        (
          receipt.prDate >= dateRange.start &&
          receipt.prDate <= dateRange.end
        );

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSupplier &&
        matchesDate
      );
    });
  }

  // -----------------------------
  // Dashboard Analytics
  // All cards use the active filters.
  // -----------------------------

  get totalPrCount(): number {
    return this.filteredReceipts.length;
  }

  get totalPrAmount(): number {
    return this.filteredReceipts.reduce(
      (total, receipt) => total + Number(receipt.totalAmount || 0),
      0
    );
  }

  get draftReceipts(): PurchaseReceiptListItem[] {
    return this.filteredReceipts.filter(
      receipt => receipt.status.toUpperCase() === 'DRAFT'
    );
  }

  get confirmedReceipts(): PurchaseReceiptListItem[] {
    return this.filteredReceipts.filter(
      receipt => receipt.status.toUpperCase() === 'CONFIRMED'
    );
  }

  get draftCount(): number {
    return this.draftReceipts.length;
  }

  get draftAmount(): number {
    return this.draftReceipts.reduce(
      (total, receipt) => total + Number(receipt.totalAmount || 0),
      0
    );
  }

  get confirmedCount(): number {
    return this.confirmedReceipts.length;
  }

  get confirmedAmount(): number {
    return this.confirmedReceipts.reduce(
      (total, receipt) => total + Number(receipt.totalAmount || 0),
      0
    );
  }

  // -----------------------------
  // Pagination
  // -----------------------------

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredReceipts.length / this.pageSize));
  }

  get paginatedReceipts(): PurchaseReceiptListItem[] {
    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredReceipts.slice(start, start + this.pageSize);
  }

  get firstRecordNumber(): number {
    return this.filteredReceipts.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastRecordNumber(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredReceipts.length
    );
  }

  onFilterChange(): void {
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
    this.searchTerm = '';
    this.selectedStatus = 'ALL';
    this.selectedSupplier = 'ALL';
    this.datePreset = 'THIS_MONTH';
    this.customStartDate = '';
    this.customEndDate = '';
    this.currentPage = 1;
  }

  // -----------------------------
  // Navigation
  // -----------------------------

  createReceipt(): void {
    this.router.navigate(['/purchase-receipts/new']);
  }

  openReceipt(receipt: PurchaseReceiptListItem): void {
    this.router.navigate(['/purchase-receipts', receipt.prId]);
  }

  goToInventory(): void {
    this.router.navigate(['/inventory']);
  }

  goToReleases(): void {
    this.router.navigate(['/releases']);
  }

  goToProduction(): void {
    this.router.navigate(['/production']);
  }

  refresh(): void {
    this.loadReceipts();
  }

  // -----------------------------
  // Formatting
  // -----------------------------

  formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  }

  getStatusClass(status: string): string {
    return status.toUpperCase() === 'CONFIRMED'
      ? 'status-confirmed'
      : 'status-draft';
  }
}
