
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { ReleaseService } from '../services/release.service';
import { ReleaseDetails } from '../models/release.model';

@Component({
  selector: 'app-release-details',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule
  ],
  templateUrl: './release-details.component.html',
  styleUrl: './release-details.component.scss'
})
export class ReleaseDetailsComponent implements OnInit {
  release: ReleaseDetails | null = null;

  isLoading = true;
  isUpdatingPayment = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private releaseService: ReleaseService
  ) {}

  ngOnInit(): void {
    const releaseId = this.route.snapshot.paramMap.get('id');

    if (!releaseId) {
      this.errorMessage = 'Invalid release ID.';
      this.isLoading = false;
      return;
    }

    this.loadRelease(releaseId);
  }

  loadRelease(releaseId: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.releaseService.getById(releaseId).subscribe({
      next: result => {
        this.release = result;
        this.isLoading = false;
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'Unable to load release details.';

        this.isLoading = false;
      }
    });
  }

  get totalQuantity(): number {
    return this.release?.items.reduce(
      (total, item) => total + item.quantity,
      0
    ) ?? 0;
  }

  get totalCost(): number {
    return this.release?.items.reduce(
      (total, item) => total + this.getItemTotalCost(item),
      0
    ) ?? 0;
  }

  get totalAllocationCount(): number {
    return this.release?.items.reduce(
      (total, item) => total + item.allocations.length,
      0
    ) ?? 0;
  }

  getItemTotalCost(
    item: ReleaseDetails['items'][number]
  ): number {
    return item.allocations.reduce(
      (total, allocation) => total + allocation.totalCost,
      0
    );
  }

  updatePaymentStatus(): void {
    if (!this.release || this.isUpdatingPayment) return;

    const nextStatus =
      this.release.paymentStatus.toUpperCase() === 'PAID'
        ? 'UNPAID'
        : 'PAID';

    const confirmed = window.confirm(
      `Change payment status to ${nextStatus}?`
    );

    if (!confirmed) return;

    this.isUpdatingPayment = true;
    this.errorMessage = '';

    this.releaseService.updatePaymentStatus(
      this.release.releaseId,
      { paymentStatus: nextStatus }
    ).subscribe({
      next: result => {
        this.release = result;
        this.isUpdatingPayment = false;
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'Unable to update payment status. Please try again.';

        this.isUpdatingPayment = false;
      }
    });
  }

  backToReleases(): void {
    this.router.navigate(['/releases']);
  }
}
