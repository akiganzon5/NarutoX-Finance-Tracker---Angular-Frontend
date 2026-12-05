
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PurchaseReceiptService } from '../services/purchase-receipt.service';
import { PurchaseReceiptDetails } from '../models/purchase-receipt.model';

@Component({
  selector: 'app-purchase-receipt-details',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './purchase-receipt-details.component.html',
  styleUrl: './purchase-receipt-details.component.scss'
})
export class PurchaseReceiptDetailsComponent implements OnInit {
  receipt: PurchaseReceiptDetails | null = null;

  isLoading = true;
  isConfirming = false;
  isDeleting = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private receiptService: PurchaseReceiptService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.router.navigate(['/purchase-receipts']);
      return;
    }

    this.loadReceipt(id);
  }

  loadReceipt(id: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.receiptService.getById(id).subscribe({
      next: receipt => {
        this.receipt = receipt;
        this.isLoading = false;
      },
      error: error => {
        console.error('Purchase Receipt details loading failed:', error);
        this.errorMessage =
          error.status === 404
            ? 'Purchase Receipt not found.'
            : 'Unable to load Purchase Receipt details.';
        this.isLoading = false;
      }
    });
  }

  get isConfirmed(): boolean {
    return this.receipt?.status.toUpperCase() === 'CONFIRMED';
  }

  editDraft(): void {
    if (!this.receipt || this.isConfirmed) {
      return;
    }

    this.router.navigate([
      '/purchase-receipts',
      this.receipt.prId,
      'edit'
    ]);
  }

  deleteDraft(): void {
    if (!this.receipt || this.isConfirmed || this.isDeleting) {
      return;
    }

    const accepted = window.confirm(
      `Delete ${this.receipt.prCode}?\n\n` +
      'This will permanently delete this Draft Purchase Receipt and all its purchased item lines. ' +
      'Inventory will not be affected. This action cannot be undone.'
    );

    if (!accepted) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.isDeleting = true;

    this.receiptService.deleteDraft(this.receipt.prId).subscribe({
      next: () => {
        this.isDeleting = false;
        this.router.navigate(['/purchase-receipts']);
      },
      error: error => {
        console.error('Purchase Receipt deletion failed:', error);
        this.errorMessage =
          error.error?.message ||
          'Unable to delete Purchase Receipt. Please refresh and try again.';
        this.isDeleting = false;
      }
    });
  }

  confirmReceipt(): void {
    if (!this.receipt || this.isConfirmed || this.isConfirming) {
      return;
    }

    const accepted = window.confirm(
      `Confirm ${this.receipt.prCode}?\n\n` +
      'This will add all items in this receipt to inventory. ' +
      'A confirmed Purchase Receipt cannot be edited, cancelled, or undone.'
    );

    if (!accepted) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.isConfirming = true;

    this.receiptService.confirm(this.receipt.prId).subscribe({
      next: receipt => {
        this.receipt = receipt;
        this.isConfirming = false;
        this.successMessage =
          'Purchase Receipt confirmed. Inventory has been updated.';
      },
      error: error => {
        console.error('Purchase Receipt confirmation failed:', error);
        this.errorMessage =
          error.error?.message ||
          'Unable to confirm Purchase Receipt. Please refresh and try again.';
        this.isConfirming = false;
      }
    });
  }

  backToList(): void {
    this.router.navigate(['/purchase-receipts']);
  }

  formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  formatDateTime(date: string | null): string {
    if (!date) return '—';

    return new Date(date).toLocaleString('en-PH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  }
}
