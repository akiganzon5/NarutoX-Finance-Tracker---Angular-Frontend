
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { ProductionService } from '../services/production.service';
import { ProductionDetails } from '../models/production.model';

@Component({
  selector: 'app-production-details',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './production-details.component.html',
  styleUrl: './production-details.component.scss'
})
export class ProductionDetailsComponent implements OnInit {
  production: ProductionDetails | null = null;

  isLoading = true;
  isProcessing = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productionService: ProductionService
  ) {}

  ngOnInit(): void {
    const productionId = this.route.snapshot.paramMap.get('id');

    if (!productionId) {
      this.errorMessage = 'Invalid production record.';
      this.isLoading = false;
      return;
    }

    this.loadProduction(productionId);
  }

  loadProduction(productionId: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productionService.getById(productionId).subscribe({
      next: production => {
        this.production = production;
        this.isLoading = false;
      },
      error: error => {
        console.error('Production details loading failed:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load production details.';
        this.isLoading = false;
      }
    });
  }

  get isDraft(): boolean {
    return this.production?.status === 'DRAFT';
  }

  get isConfirmed(): boolean {
    return this.production?.status === 'CONFIRMED';
  }

  get totalIngredients(): number {
    return this.production?.items.length ?? 0;
  }

  get totalAllocations(): number {
    return this.production?.items.reduce(
      (total, item) => total + item.allocations.length,
      0
    ) ?? 0;
  }

  editDraft(): void {
    if (!this.production || !this.isDraft) return;

    this.router.navigate(['/production/edit', this.production.productionId]);
  }

  deleteDraft(): void {
    if (!this.production || !this.isDraft || this.isProcessing) return;

    const accepted = window.confirm(
      `Delete Production ${this.production.productionCode}?\n\n` +
      'This Draft will be permanently deleted. Inventory will not be affected.'
    );

    if (!accepted) return;

    this.isProcessing = true;
    this.errorMessage = '';

    this.productionService.deleteDraft(this.production.productionId).subscribe({
      next: () => {
        this.isProcessing = false;
        this.router.navigate(['/production']);
      },
      error: error => {
        console.error('Production Draft deletion failed:', error);
        this.errorMessage =
          error.error?.message || 'Unable to delete this Production Draft.';
        this.isProcessing = false;
      }
    });
  }

  confirmProduction(): void {
    if (!this.production || !this.isDraft || this.isProcessing) return;

    const accepted = window.confirm(
      `Confirm Production ${this.production.productionCode}?\n\n` +
      'This will recalculate FIFO allocations, deduct raw materials, ' +
      'and add the finished-product output to inventory.\n\n' +
      'A confirmed Production cannot be edited or deleted.'
    );

    if (!accepted) return;

    this.isProcessing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productionService.confirm(this.production.productionId).subscribe({
      next: production => {
        this.production = production;
        this.successMessage = 'Production successfully confirmed.';
        this.isProcessing = false;
      },
      error: error => {
        console.error('Production confirmation failed:', error);
        this.errorMessage =
          error.error?.message ||
          'Unable to confirm Production. Please review available inventory.';
        this.isProcessing = false;
      }
    });
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  }

  backToProduction(): void {
    this.router.navigate(['/production']);
  }
}
