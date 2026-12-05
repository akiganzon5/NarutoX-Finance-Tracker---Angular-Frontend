
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';

import {
  ProductFormService,
  UnitOfMeasureOption
} from '../services/product-form.service';

import { ProductDetails } from '../models/product-details.model';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss'
})
export class ProductFormComponent implements OnInit {
  productForm!: FormGroup;

  unitsOfMeasure: UnitOfMeasureOption[] = [];

  productId: string | null = null;
  isEditMode = false;

  product: ProductDetails | null = null;

  isLoading = true;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private productFormService: ProductFormService
  ) {}

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id');
    this.isEditMode = !!this.productId;

    this.initializeForm();
    this.loadFormData();
  }

  initializeForm(): void {
    this.productForm = this.fb.group({
      productName: ['', [
        Validators.required,
        Validators.maxLength(150)
      ]],

      category: ['RAW', Validators.required],

      baseUomId: ['', Validators.required],

      piecesPerBox: [null, Validators.min(1)],

      weightPerPiece: [null, Validators.min(0.001)],

      weightUomId: [null]
    });

    this.productForm.get('category')?.valueChanges.subscribe(category => {
      if (category === 'RAW') {
        this.clearPackagingFields();
      }
    });
  }

  loadFormData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productFormService.getUnitsOfMeasure().subscribe({
      next: units => {
        this.unitsOfMeasure = units;

        if (this.isEditMode && this.productId) {
          this.loadProduct(this.productId);
        } else {
          this.isLoading = false;
        }
      },
      error: error => {
        console.error('UOM loading failed:', error);
        this.errorMessage =
          'Unable to load units of measure. Please try again.';
        this.isLoading = false;
      }
    });
  }

  loadProduct(productId: string): void {
    this.productFormService.getProduct(productId).subscribe({
      next: product => {
        this.product = product;

        this.productForm.patchValue({
          productName: product.productName,
          category: product.category,
          baseUomId: product.baseUomId,
          piecesPerBox: product.piecesPerBox,
          weightPerPiece: product.weightPerPiece,
          weightUomId: product.weightUomId
        });

        // Category and base UOM are not editable through the backend update DTO.
        this.productForm.get('category')?.disable();
        this.productForm.get('baseUomId')?.disable();

        this.isLoading = false;
      },
      error: error => {
        console.error('Product loading failed:', error);

        this.errorMessage = error.status === 404
          ? 'The requested product could not be found.'
          : 'Unable to load product details. Please try again.';

        this.isLoading = false;
      }
    });
  }

  clearPackagingFields(): void {
    this.productForm.patchValue({
      piecesPerBox: null,
      weightPerPiece: null,
      weightUomId: null
    });
  }

  get isFinishedProduct(): boolean {
    return this.productForm.get('category')?.value === 'FINISHED';
  }

  get selectedBaseUom(): UnitOfMeasureOption | undefined {
    const uomId = this.productForm.get('baseUomId')?.value;

    return this.unitsOfMeasure.find(uom => uom.uomId === uomId);
  }

  get selectedWeightUom(): UnitOfMeasureOption | undefined {
    const uomId = this.productForm.get('weightUomId')?.value;

    return this.unitsOfMeasure.find(uom => uom.uomId === uomId);
  }

  get productNameControl() {
    return this.productForm.get('productName');
  }

  validatePackaging(): boolean {
    if (!this.isFinishedProduct) {
      return true;
    }

    const weightPerPiece = this.productForm.get('weightPerPiece')?.value;
    const weightUomId = this.productForm.get('weightUomId')?.value;

    if (weightPerPiece !== null && weightPerPiece !== '' && !weightUomId) {
      this.errorMessage =
        'Please select a weight unit when entering weight per piece.';
      return false;
    }

    if ((!weightPerPiece || Number(weightPerPiece) <= 0) && weightUomId) {
      this.errorMessage =
        'Please enter a weight per piece or clear the weight unit.';
      return false;
    }

    return true;
  }

  saveProduct(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.errorMessage = 'Please complete all required fields correctly.';
      return;
    }

    if (!this.validatePackaging()) {
      return;
    }

    const formValue = this.productForm.getRawValue();

    const productName = String(formValue.productName).trim();

    if (!productName) {
      this.errorMessage = 'Product name is required.';
      return;
    }

    const piecesPerBox = this.isFinishedProduct && formValue.piecesPerBox !== null
      && formValue.piecesPerBox !== ''
      ? Number(formValue.piecesPerBox)
      : null;

    const weightPerPiece = this.isFinishedProduct && formValue.weightPerPiece !== null
      && formValue.weightPerPiece !== ''
      ? Number(formValue.weightPerPiece)
      : null;

    const weightUomId = weightPerPiece !== null
      ? formValue.weightUomId
      : null;

    this.isSaving = true;

    if (this.isEditMode && this.productId) {
      this.productFormService.updateProduct(this.productId, {
        productName,
        piecesPerBox,
        weightPerPiece,
        weightUomId
      }).subscribe({
        next: () => {
          this.isSaving = false;
          this.router.navigate(['/inventory', this.productId]);
        },
        error: error => {
          console.error('Product update failed:', error);

          this.errorMessage =
            error.error?.message ||
            'Unable to update product. Please try again.';

          this.isSaving = false;
        }
      });

      return;
    }

    this.productFormService.createProduct({
      productName,
      category: formValue.category,
      baseUomId: formValue.baseUomId,
      piecesPerBox,
      weightPerPiece,
      weightUomId
    }).subscribe({
      next: product => {
        this.isSaving = false;
        this.router.navigate(['/inventory', product.productId]);
      },
      error: error => {
        console.error('Product creation failed:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to create product. Please try again.';

        this.isSaving = false;
      }
    });
  }

  cancel(): void {
    if (this.isEditMode && this.productId) {
      this.router.navigate(['/inventory', this.productId]);
      return;
    }

    this.router.navigate(['/inventory']);
  }
}
