
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { InventoryService, InventoryProduct } from '../../inventory/services/inventory.service';
import { ProductDetailsService } from '../../inventory/services/product-details.service';
import { ReleaseService } from '../services/release.service';

import {
  CreateReleaseRequest,
  ReleasePreview,
  ReleaseDetails
} from '../models/release.model';

@Component({
  selector: 'app-release-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './release-form.component.html',
  styleUrl: './release-form.component.scss'
})
export class ReleaseFormComponent implements OnInit {
  form: FormGroup;
  products: InventoryProduct[] = [];

  isLoadingProducts = false;
  isPreviewing = false;
  isSaving = false;

  errorMessage = '';
  preview: ReleasePreview | null = null;
  showReview = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private productDetailsService: ProductDetailsService,
    private releaseService: ReleaseService,
    private router: Router
  ) {
    this.form = this.fb.group({
      releaseDate: [this.getToday(), Validators.required],
      destination: ['MAKATI', Validators.required],
      paymentStatus: ['UNPAID', Validators.required],
      items: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.loadProducts();
    this.addItem();
  }

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  get hasInsufficientStock(): boolean {
    return this.items.controls.some((_, index) =>
      this.isItemStockInsufficient(index)
    );
  }

  get canReview(): boolean {
    return !this.isLoadingProducts &&
      !this.isPreviewing &&
      !this.isSaving &&
      !this.hasInsufficientStock;
  }

  private getToday(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private createItem(): FormGroup {
    return this.fb.group({
      productId: ['', Validators.required],
      quantity: [null, [
        Validators.required,
        Validators.min(0.001)
      ]],
      uomId: [''],
      uomAbbreviation: [''],
      productCode: [''],
      productName: [''],
      currentStock: [0],
      isLoadingUom: [false]
    });
  }

  addItem(): void {
    this.items.push(this.createItem());
    this.errorMessage = '';
  }

  removeItem(index: number): void {
    if (this.items.length <= 1) return;

    this.items.removeAt(index);
    this.errorMessage = '';
  }

  loadProducts(): void {
    this.isLoadingProducts = true;

    this.inventoryService.getInventorySummary().subscribe({
      next: result => {
        this.products = result.products
          .filter(product => product.isActive)
          .sort((a, b) => a.productName.localeCompare(b.productName));

        this.isLoadingProducts = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load inventory products.';
        this.isLoadingProducts = false;
      }
    });
  }

  onProductSelected(index: number): void {
    const item = this.items.at(index) as FormGroup;
    const productId = item.get('productId')?.value;

    if (productId && this.isProductAlreadySelected(productId, index)) {
      item.patchValue({
        productId: '',
        uomId: '',
        uomAbbreviation: '',
        productCode: '',
        productName: '',
        currentStock: 0,
        quantity: null,
        isLoadingUom: false
      });

      this.errorMessage =
        'This product is already on the list. Update the quantity on its existing line.';
      return;
    }

    const product = this.products.find(p => p.productId === productId);

    item.patchValue({
      uomId: '',
      uomAbbreviation: '',
      productCode: product?.productCode ?? '',
      productName: product?.productName ?? '',
      currentStock: product?.currentStock ?? 0,
      isLoadingUom: !!productId
    });

    this.errorMessage = '';

    if (!productId) return;

    this.productDetailsService.getProductDetails(productId).subscribe({
      next: details => {
        item.patchValue({
          uomId: details.baseUomId,
          uomAbbreviation: details.baseUomAbbreviation,
          isLoadingUom: false
        });
      },
      error: () => {
        item.patchValue({ isLoadingUom: false });
        this.errorMessage =
          `Unable to load the unit of measure for ${product?.productName ?? 'the selected product'}.`;
      }
    });
  }

  isProductAlreadySelected(productId: string, currentIndex: number): boolean {
    return this.items.controls.some((control, index) =>
      index !== currentIndex &&
      control.get('productId')?.value === productId
    );
  }

  isProductOptionDisabled(productId: string, currentIndex: number): boolean {
    return this.isProductAlreadySelected(productId, currentIndex);
  }

  getSelectedProduct(index: number): InventoryProduct | undefined {
    const productId = this.items.at(index).get('productId')?.value;
    return this.products.find(p => p.productId === productId);
  }

  getAvailableStock(index: number): number {
    return Number(this.items.at(index).get('currentStock')?.value ?? 0);
  }

  getRequestedQuantity(index: number): number {
    return Number(this.items.at(index).get('quantity')?.value ?? 0);
  }

  getRemainingStock(index: number): number {
    return this.getAvailableStock(index) - this.getRequestedQuantity(index);
  }

  isItemStockInsufficient(index: number): boolean {
    const item = this.items.at(index);
    const productId = item.get('productId')?.value;
    const rawQuantity = item.get('quantity')?.value;

    if (!productId || rawQuantity === null || rawQuantity === '') {
      return false;
    }

    const quantity = Number(rawQuantity);
    return Number.isFinite(quantity) &&
      quantity > this.getAvailableStock(index);
  }

  getShortage(index: number): number {
    return Math.max(0, -this.getRemainingStock(index));
  }

  validateForm(): boolean {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.errorMessage = 'Please complete all required fields.';
      return false;
    }

    if (this.items.length === 0) {
      this.errorMessage = 'Add at least one product.';
      return false;
    }

    const productIds = this.items.controls.map(
      item => item.get('productId')?.value
    );

    if (new Set(productIds).size !== productIds.length) {
      this.errorMessage =
        'A product can only appear once. Update its quantity on the existing line.';
      return false;
    }

    for (let index = 0; index < this.items.length; index++) {
      const item = this.items.at(index);

      if (!item.get('uomId')?.value || item.get('isLoadingUom')?.value) {
        this.errorMessage =
          'Please wait until the unit of measure has loaded for every product.';
        return false;
      }

      const quantity = Number(item.get('quantity')?.value);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        this.errorMessage = 'All quantities must be greater than zero.';
        return false;
      }

      if (quantity > 999999999) {
        this.errorMessage = 'A quantity is too large.';
        return false;
      }

      if (this.isItemStockInsufficient(index)) {
        const product = this.getSelectedProduct(index);
        this.errorMessage =
          `Insufficient stock for ${product?.productName ?? 'a selected product'}. ` +
          `Short by ${this.getShortage(index).toFixed(3)} ${product?.baseUom ?? ''}.`;
        return false;
      }
    }

    this.errorMessage = '';
    return true;
  }

  private buildRequest(): CreateReleaseRequest {
    return {
      releaseDate: this.form.get('releaseDate')?.value,
      destination: this.form.get('destination')?.value,
      paymentStatus: this.form.get('paymentStatus')?.value,
      items: this.items.controls.map(item => ({
        productId: item.get('productId')?.value,
        quantity: Number(item.get('quantity')?.value),
        uomId: item.get('uomId')?.value
      }))
    };
  }

  reviewRelease(): void {
    if (!this.validateForm()) return;

    this.isPreviewing = true;
    this.errorMessage = '';

    this.releaseService.preview(this.buildRequest()).subscribe({
      next: result => {
        this.preview = result;
        this.showReview = true;
        this.isPreviewing = false;
      },
      error: error => {
        this.errorMessage =
          error?.error?.message || 'Unable to generate release preview.';
        this.isPreviewing = false;
      }
    });
  }

  closeReview(): void {
    if (this.isSaving) return;

    this.showReview = false;
    this.preview = null;
  }

  confirmRelease(): void {
    if (!this.preview || this.isSaving) return;

    this.isSaving = true;
    this.errorMessage = '';

    this.releaseService.create(this.buildRequest()).subscribe({
      next: (result: ReleaseDetails) => {
        this.isSaving = false;
        this.showReview = false;
        this.router.navigate(['/releases', result.releaseId]);
      },
      error: error => {
        this.isSaving = false;
        this.errorMessage =
          error?.error?.message ||
          'Unable to save the release. Please review the inventory and try again.';

        this.showReview = false;
        this.preview = null;
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/releases']);
  }
}
