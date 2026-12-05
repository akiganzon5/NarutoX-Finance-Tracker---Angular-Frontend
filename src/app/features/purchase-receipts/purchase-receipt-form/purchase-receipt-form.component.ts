
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import {
  InventoryService,
  InventoryProduct
} from '../../inventory/services/inventory.service';
import { ProductFormService } from '../../inventory/services/product-form.service';
import { ProductDetails } from '../../inventory/models/product-details.model';
import { PurchaseReceiptService } from '../services/purchase-receipt.service';
import { CreatePurchaseReceiptRequest } from '../models/purchase-receipt.model';

@Component({
  selector: 'app-purchase-receipt-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './purchase-receipt-form.component.html',
  styleUrl: './purchase-receipt-form.component.scss'
})
export class PurchaseReceiptFormComponent implements OnInit {
  form!: FormGroup;

  rawMaterials: InventoryProduct[] = [];
  productDetails: Record<string, ProductDetails> = {};

  receiptId: string | null = null;
  isEditMode = false;
  isLoadingReceipt = false;
  isLoadingProducts = true;
  isSaving = false;
  errorMessage = '';
  receiptLoadFailed = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private inventoryService: InventoryService,
    private productFormService: ProductFormService,
    private receiptService: PurchaseReceiptService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      prDate: [this.getToday(), Validators.required],
      supplierName: ['', Validators.maxLength(150)],
      items: this.fb.array([this.createItemGroup()])
    });

    this.receiptId = this.route.snapshot.paramMap.get('id');
    this.isEditMode = !!this.receiptId;

    this.loadRawMaterials();

    if (this.receiptId) {
      this.loadReceiptForEdit(this.receiptId);
    }
  }

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  createItemGroup(): FormGroup {
    return this.fb.group({
      productId: ['', Validators.required],
      quantity: [null, [Validators.required, Validators.min(0.001)]],
      uomId: ['', Validators.required],
      uomAbbreviation: [''],
      pricePerUnit: [null, [Validators.required, Validators.min(0)]],
      isLoadingProduct: [false]
    });
  }

  getToday(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadRawMaterials(): void {
    this.isLoadingProducts = true;

    this.inventoryService.getInventorySummary().subscribe({
      next: summary => {
        this.rawMaterials = summary.products.filter(
          product =>
            product.isActive &&
            product.category.toUpperCase() === 'RAW'
        );
        this.isLoadingProducts = false;
      },
      error: error => {
        console.error('Raw materials loading failed:', error);
        this.errorMessage = 'Unable to load raw materials. Please try again.';
        this.isLoadingProducts = false;
      }
    });
  }

  loadReceiptForEdit(id: string): void {
    this.isLoadingReceipt = true;
    this.errorMessage = '';

    this.receiptService.getById(id).subscribe({
      next: receipt => {
        if (receipt.status.toUpperCase() !== 'DRAFT') {
          this.errorMessage =
            'Only Draft Purchase Receipts can be edited.';
          this.isLoadingReceipt = false;
          return;
        }

        this.form.patchValue({
          prDate: receipt.prDate,
          supplierName: receipt.supplierName || ''
        });

        this.items.clear();

        receipt.items.forEach(receiptItem => {
          const itemGroup = this.createItemGroup();

          itemGroup.patchValue({
            productId: receiptItem.productId,
            quantity: receiptItem.quantity,
            uomId: receiptItem.uomId,
            uomAbbreviation: receiptItem.uomAbbreviation,
            pricePerUnit: receiptItem.pricePerUnit
          });

          this.items.push(itemGroup);
          this.loadProductDetailsForEdit(
            receiptItem.productId,
            itemGroup
          );
        });

        this.isLoadingReceipt = false;
      },
      error: error => {
        console.error('Purchase Receipt loading for edit failed:', error);
        this.errorMessage =
          error.error?.message ||
          'Unable to load this Purchase Receipt for editing.';
        this.isLoadingReceipt = false;
      }
    });
  }

  loadProductDetailsForEdit(
    productId: string,
    item: FormGroup
  ): void {
    const cached = this.productDetails[productId];

    if (cached) {
      item.patchValue({
        uomId: cached.baseUomId,
        uomAbbreviation: cached.baseUomAbbreviation
      });
      return;
    }

    item.patchValue({ isLoadingProduct: true });

    this.productFormService.getProduct(productId).subscribe({
      next: product => {
        this.productDetails[productId] = product;

        item.patchValue({
          uomId: product.baseUomId,
          uomAbbreviation: product.baseUomAbbreviation,
          isLoadingProduct: false
        });
      },
      error: error => {
        console.error('Product details loading failed:', error);
        item.patchValue({ isLoadingProduct: false });
        this.errorMessage =
          'Unable to load one or more purchased product details.';
      }
    });
  }

  addItem(): void {
    this.items.push(this.createItemGroup());
  }

  removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
    }
  }

  onProductSelected(index: number): void {
    const item = this.items.at(index) as FormGroup;
    const productId = item.get('productId')?.value;

    item.patchValue({
      uomId: '',
      uomAbbreviation: '',
      isLoadingProduct: true
    });

    if (!productId) {
      item.patchValue({ isLoadingProduct: false });
      return;
    }

    const cached = this.productDetails[productId];

    if (cached) {
      item.patchValue({
        uomId: cached.baseUomId,
        uomAbbreviation: cached.baseUomAbbreviation,
        isLoadingProduct: false
      });
      return;
    }

    this.productFormService.getProduct(productId).subscribe({
      next: product => {
        this.productDetails[productId] = product;

        item.patchValue({
          uomId: product.baseUomId,
          uomAbbreviation: product.baseUomAbbreviation,
          isLoadingProduct: false
        });
      },
      error: error => {
        console.error('Selected product loading failed:', error);
        item.patchValue({ isLoadingProduct: false });
        this.errorMessage = 'Unable to load the selected product details.';
      }
    });
  }

  getLineTotal(index: number): number {
    const item = this.items.at(index);
    const quantity = Number(item.get('quantity')?.value) || 0;
    const price = Number(item.get('pricePerUnit')?.value) || 0;
    return quantity * price;
  }

  get totalAmount(): number {
    return this.items.controls.reduce(
      (total, _, index) => total + this.getLineTotal(index),
      0
    );
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  }

  saveDraft(): void {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Please complete all required fields correctly.';
      return;
    }

    const rawItems = this.items.getRawValue();

    if (rawItems.some((item: any) => item.isLoadingProduct || !item.uomId)) {
      this.errorMessage =
        'Please wait for the selected product details to load.';
      return;
    }

    const request: CreatePurchaseReceiptRequest = {
      prDate: this.form.get('prDate')?.value,
      supplierName: String(
        this.form.get('supplierName')?.value ?? ''
      ).trim(),
      items: rawItems.map((item: any) => ({
        productId: item.productId,
        quantity: Number(item.quantity),
        uomId: item.uomId,
        pricePerUnit: Number(item.pricePerUnit)
      }))
    };

    this.isSaving = true;

    const saveRequest = this.isEditMode && this.receiptId
      ? this.receiptService.updateDraft(this.receiptId, request)
      : this.receiptService.createDraft(request);

    saveRequest.subscribe({
      next: receipt => {
        this.isSaving = false;
        this.router.navigate(['/purchase-receipts', receipt.prId]);
      },
      error: error => {
        console.error('Purchase Receipt save failed:', error);
        this.errorMessage =
          error.error?.message ||
          'Unable to save Purchase Receipt. Please try again.';
        this.isSaving = false;
      }
    });
  }

  cancel(): void {
    if (this.receiptId) {
      this.router.navigate(['/purchase-receipts', this.receiptId]);
    } else {
      this.router.navigate(['/purchase-receipts']);
    }
  }
}
