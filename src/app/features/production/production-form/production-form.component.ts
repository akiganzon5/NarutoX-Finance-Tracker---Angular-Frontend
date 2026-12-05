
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
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';

import {
  InventoryService,
  InventoryProduct
} from '../../inventory/services/inventory.service';
import { ProductDetailsService } from '../../inventory/services/product-details.service';
import { ProductDetails } from '../../inventory/models/product-details.model';
import { ProductionService } from '../services/production.service';
import {
  CreateProductionRequest,
  ProductionPreview,
  ProductionDetails
} from '../models/production.model';

@Component({
  selector: 'app-production-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './production-form.component.html',
  styleUrl: './production-form.component.scss'
})
export class ProductionFormComponent implements OnInit {
  form!: FormGroup;

  finishedProducts: InventoryProduct[] = [];
  rawMaterials: InventoryProduct[] = [];

  productDetails: Record<string, ProductDetails> = {};

  previewResult: ProductionPreview | null = null;

  productionId: string | null = null;
  isEditMode = false;
  isEditLoadFailed = false;

  isLoadingProducts = true;
  isLoadingProduction = false;
  isLoadingProductDetails = false;
  isPreviewing = false;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private inventoryService: InventoryService,
    private productDetailsService: ProductDetailsService,
    private productionService: ProductionService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      productionDate: [this.getToday(), Validators.required],
      finishedProductId: ['', Validators.required],
      outputQuantity: [null, [Validators.required, Validators.min(0.001)]],
      outputUomId: ['', Validators.required],
      overheadPercentage: [
        0,
        [Validators.required, Validators.min(0), Validators.max(100000)]
      ],
      items: this.fb.array([this.createIngredientGroup()])
    });

    this.productionId = this.route.snapshot.paramMap.get('id');
    this.isEditMode = !!this.productionId;

    this.loadProducts();
  }

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  getToday(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  createIngredientGroup(): FormGroup {
    return this.fb.group({
      productId: ['', Validators.required],
      quantityUsed: [null, [Validators.required, Validators.min(0.001)]],
      uomId: ['', Validators.required],
      uomAbbreviation: [''],
      isLoadingProduct: [false]
    });
  }

  // LOAD PRODUCTS
  loadProducts(): void {
    this.isLoadingProducts = true;
    this.errorMessage = '';

    this.inventoryService.getInventorySummary().subscribe({
      next: summary => {
        this.finishedProducts = summary.products.filter(
          product =>
            product.isActive &&
            product.category.toUpperCase() === 'FINISHED'
        );

        this.rawMaterials = summary.products.filter(
          product =>
            product.isActive &&
            product.category.toUpperCase() === 'RAW'
        );

        this.isLoadingProducts = false;

        if (this.isEditMode && this.productionId) {
          this.loadExistingProduction(this.productionId);
        }
      },
      error: error => {
        console.error('Production products loading failed:', error);
        this.errorMessage = 'Unable to load products. Please try again.';
        this.isLoadingProducts = false;
      }
    });
  }

  // LOAD EXISTING DRAFT FOR EDITING
  loadExistingProduction(id: string): void {
    this.isLoadingProduction = true;
    this.isEditLoadFailed = false;
    this.errorMessage = '';

    this.productionService.getById(id).subscribe({
      next: production => {
        if (production.status !== 'DRAFT') {
          this.router.navigate(['/production', id]);
          return;
        }

        this.populateEditForm(production);
      },
      error: error => {
        console.error('Production Draft loading failed:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to load this Production Draft.';

        this.isEditLoadFailed = true;
        this.isLoadingProduction = false;
      }
    });
  }

  // POPULATE EXISTING DRAFT
  populateEditForm(production: ProductionDetails): void {
    const productIds = [
      production.finishedProductId,
      ...production.items.map(item => item.productId)
    ];

    const uniqueProductIds = [...new Set(productIds)];

    this.isLoadingProductDetails = true;

    forkJoin(
      uniqueProductIds.map(id =>
        this.productDetailsService.getProductDetails(id)
      )
    ).subscribe({
      next: details => {
        details.forEach(product => {
          this.productDetails[product.productId] = product;
        });

        while (this.items.length > 0) {
          this.items.removeAt(0);
        }

        if (production.items.length > 0) {
          production.items.forEach(item => {
            const product = this.productDetails[item.productId];

            const ingredient = this.createIngredientGroup();

            ingredient.patchValue({
              productId: item.productId,
              quantityUsed: item.quantityUsed,
              uomId: item.uomId,
              uomAbbreviation:
                product?.baseUomAbbreviation || item.uomAbbreviation,
              isLoadingProduct: false
            });

            this.items.push(ingredient);
          });
        } else {
          this.items.push(this.createIngredientGroup());
        }

        const finishedProduct =
          this.productDetails[production.finishedProductId];

        this.form.patchValue({
          productionDate: production.productionDate.substring(0, 10),
          finishedProductId: production.finishedProductId,
          outputQuantity: production.outputQuantity,
          outputUomId:
            finishedProduct?.baseUomId || production.outputUomId,
          overheadPercentage: production.overheadPercentage
        });

        this.isLoadingProductDetails = false;
        this.isLoadingProduction = false;
        this.clearPreview();
      },
      error: error => {
        console.error('Production product details loading failed:', error);

        this.errorMessage =
          'Unable to load product UOM details for this Draft.';

        this.isLoadingProductDetails = false;
        this.isLoadingProduction = false;
        this.isEditLoadFailed = true;
      }
    });
  }

  // INGREDIENT MANAGEMENT
  addIngredient(): void {
    this.items.push(this.createIngredientGroup());
    this.clearPreview();
  }

  removeIngredient(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
      this.clearPreview();
    }
  }

  isIngredientAlreadySelected(
    productId: string,
    currentIndex: number
  ): boolean {
    return this.items.controls.some((control, index) =>
      index !== currentIndex &&
      control.get('productId')?.value === productId
    );
  }

  // AVAILABLE STOCK
  getAvailableStock(productId: string): number {
    const product = this.rawMaterials.find(
      item => item.productId === productId
    );

    return product?.currentStock ?? 0;
  }

  getIngredientAvailableStock(index: number): number | null {
    const productId = this.items.at(index).get('productId')?.value;

    if (!productId) {
      return null;
    }

    return this.getAvailableStock(productId);
  }

  getIngredientRemainingStock(index: number): number | null {
    const item = this.items.at(index);
    const available = this.getIngredientAvailableStock(index);

    if (available === null) {
      return null;
    }

    const quantityUsed =
      Number(item.get('quantityUsed')?.value) || 0;

    return available - quantityUsed;
  }

  isIngredientStockInsufficient(index: number): boolean {
    const item = this.items.at(index);
    const available = this.getIngredientAvailableStock(index);

    if (available === null) {
      return false;
    }

    const quantityUsed =
      Number(item.get('quantityUsed')?.value) || 0;

    return quantityUsed > available;
  }

  // FINISHED PRODUCT SELECTION
  onFinishedProductSelected(): void {
    const productId = this.form.get('finishedProductId')?.value;

    this.form.patchValue({ outputUomId: '' });
    this.clearPreview();

    if (!productId) return;

    const cached = this.productDetails[productId];

    if (cached) {
      this.form.patchValue({
        outputUomId: cached.baseUomId
      });
      return;
    }

    this.isLoadingProductDetails = true;

    this.productDetailsService.getProductDetails(productId).subscribe({
      next: product => {
        this.productDetails[productId] = product;

        if (this.form.get('finishedProductId')?.value === productId) {
          this.form.patchValue({
            outputUomId: product.baseUomId
          });
        }

        this.isLoadingProductDetails = false;
      },
      error: error => {
        console.error('Finished Product details loading failed:', error);
        this.errorMessage = 'Unable to load Finished Product UOM.';
        this.isLoadingProductDetails = false;
      }
    });
  }

  // RAW MATERIAL SELECTION
  onIngredientSelected(index: number): void {
    const item = this.items.at(index) as FormGroup;
    const productId = item.get('productId')?.value;

    item.patchValue({
      uomId: '',
      uomAbbreviation: '',
      isLoadingProduct: true
    });

    this.clearPreview();

    if (!productId) {
      item.patchValue({
        isLoadingProduct: false
      });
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

    this.productDetailsService.getProductDetails(productId).subscribe({
      next: product => {
        this.productDetails[productId] = product;

        if (item.get('productId')?.value === productId) {
          item.patchValue({
            uomId: product.baseUomId,
            uomAbbreviation: product.baseUomAbbreviation,
            isLoadingProduct: false
          });
        }
      },
      error: error => {
        console.error('Ingredient details loading failed:', error);

        item.patchValue({
          isLoadingProduct: false
        });

        this.errorMessage =
          'Unable to load the selected ingredient UOM.';
      }
    });
  }

  // BUILD REQUEST
  buildRequest(): CreateProductionRequest {
    const value = this.form.getRawValue();

    return {
      productionDate: value.productionDate,
      finishedProductId: value.finishedProductId,
      outputQuantity: Number(value.outputQuantity),
      outputUomId: value.outputUomId,
      overheadPercentage: Number(value.overheadPercentage),
      items: value.items.map((item: any) => ({
        productId: item.productId,
        quantityUsed: Number(item.quantityUsed),
        uomId: item.uomId
      }))
    };
  }

  // FORM VALIDATION
  validateForm(): boolean {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage =
        'Please complete all required fields correctly.';
      return false;
    }

    const rawItems = this.items.getRawValue();

    if (
      rawItems.some(
        (item: any) => item.isLoadingProduct || !item.uomId
      )
    ) {
      this.errorMessage =
        'Please wait for all ingredient details to load.';
      return false;
    }

    const selectedIds = rawItems.map(
      (item: any) => item.productId
    );

    if (new Set(selectedIds).size !== selectedIds.length) {
      this.errorMessage =
        'Each ingredient can only be selected once.';
      return false;
    }

    return true;
  }

  // CHECK STOCK BEFORE FIFO PREVIEW
  hasInsufficientStock(): boolean {
    const insufficientIndex = this.items.controls.findIndex(
      (_, index) => this.isIngredientStockInsufficient(index)
    );

    if (insufficientIndex === -1) {
      return false;
    }

    const item = this.items.at(insufficientIndex);
    const productId = item.get('productId')?.value;

    const product = this.rawMaterials.find(
      p => p.productId === productId
    );

    this.errorMessage =
      `Insufficient stock for ${product?.productName}. ` +
      `Available: ${this.getAvailableStock(productId)} ` +
      `${product?.baseUom}.`;

    return true;
  }

  // FIFO PREVIEW
  previewProduction(): void {
    this.previewResult = null;

    if (!this.validateForm()) return;

    if (this.hasInsufficientStock()) return;

    this.isPreviewing = true;

    this.productionService.preview(this.buildRequest()).subscribe({
      next: preview => {
        this.loadAllocationSourceCodes(preview);
      },
      error: error => {
        console.error('Production preview failed:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to generate FIFO preview. Please check the available stock.';

        this.isPreviewing = false;
      }
    });
  }

  // LOAD FIFO SOURCE REFERENCES
  loadAllocationSourceCodes(preview: ProductionPreview): void {
    if (preview.items.length === 0) {
      this.previewResult = preview;
      this.isPreviewing = false;
      return;
    }

    forkJoin(
      preview.items.map(item =>
        this.productDetailsService.getProductLots(item.productId)
      )
    ).subscribe({
      next: lotsByIngredient => {
        preview.items.forEach((item, index) => {
          const lots = lotsByIngredient[index];

          item.allocations.forEach(allocation => {
            const lot = lots.find(
              candidate => candidate.lotId === allocation.lotId
            );

            allocation.sourceCode =
              lot?.sourceCode || allocation.lotId;
          });
        });

        this.previewResult = preview;
        this.isPreviewing = false;
      },
      error: error => {
        console.error('Inventory lot lookup failed:', error);

        preview.items.forEach(item => {
          item.allocations.forEach(allocation => {
            allocation.sourceCode = allocation.lotId;
          });
        });

        this.previewResult = preview;
        this.isPreviewing = false;
      }
    });
  }

  // CLEAR PREVIEW
  clearPreview(): void {
    this.previewResult = null;
    this.errorMessage = '';
    this.successMessage = '';
  }

  // SAVE OR UPDATE DRAFT
  saveDraft(): void {
    if (
      this.isSaving ||
      this.isLoadingProductDetails ||
      !this.validateForm()
    ) {
      return;
    }

    this.isSaving = true;

    const request = this.buildRequest();

    const saveRequest = this.isEditMode && this.productionId
      ? this.productionService.updateDraft(this.productionId, request)
      : this.productionService.create(request);

    saveRequest.subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/production']);
      },
      error: error => {
        console.error('Production Draft saving failed:', error);

        this.errorMessage =
          error.error?.message ||
          `Unable to ${this.isEditMode ? 'update' : 'save'} Production Draft. Please try again.`;

        this.isSaving = false;
      }
    });
  }

  // FORMAT CURRENCY
  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  }

  // CANCEL
  cancel(): void {
    if (this.isEditMode && this.productionId) {
      this.router.navigate(['/production', this.productionId]);
      return;
    }

    this.router.navigate(['/production']);
  }
}
