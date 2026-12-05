
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import {
  InventoryService,
  InventoryProduct,
  InventorySummary
} from './services/inventory.service';

type InventoryCategory = 'ALL' | 'RAW' | 'FINISHED';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule
  ],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.scss'
})
export class InventoryComponent implements OnInit {
  summary: InventorySummary | null = null;

  isLoading = true;
  errorMessage = '';

  searchTerm = '';
  selectedCategory: InventoryCategory = 'ALL';

  constructor(
    private inventoryService: InventoryService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadInventory();
  }

  loadInventory(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.inventoryService.getInventorySummary().subscribe({
      next: response => {
        this.summary = response;
        this.isLoading = false;
      },
      error: error => {
        console.error('Inventory loading failed:', error);

        this.errorMessage = error.status === 401
          ? 'Your session has expired. Please sign in again.'
          : 'Unable to load inventory. Please try again.';

        this.isLoading = false;
      }
    });
  }

  get filteredProducts(): InventoryProduct[] {
    const products = this.summary?.products ?? [];
    const search = this.searchTerm.trim().toLowerCase();

    return products
      .filter(product => product.isActive)
      .filter(product =>
        this.selectedCategory === 'ALL' ||
        product.category === this.selectedCategory
      )
      .filter(product =>
        !search ||
        product.productName.toLowerCase().includes(search) ||
        product.productCode.toLowerCase().includes(search)
      )
      .sort((a, b) =>
        a.productName.localeCompare(b.productName)
      );
  }

  get totalActiveProducts(): number {
    return (this.summary?.products ?? [])
      .filter(product => product.isActive).length;
  }

  get totalRawMaterials(): number {
    return (this.summary?.products ?? [])
      .filter(product => product.isActive && product.category === 'RAW')
      .length;
  }

  get totalFinishedProducts(): number {
    return (this.summary?.products ?? [])
      .filter(product => product.isActive && product.category === 'FINISHED')
      .length;
  }

  selectCategory(category: InventoryCategory): void {
    this.selectedCategory = category;
  }

  openProduct(product: InventoryProduct): void {
    this.router.navigate(['/inventory', product.productId]);
  }

  createProduct(): void {
    this.router.navigate(['/inventory/new']);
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

  goToPurchaseReceipts(): void {
    this.router.navigate(['/purchase-receipts']);
  }

  getCategoryLabel(category: string): string {
    return category === 'RAW' ? 'RAW MATERIAL' : 'FINISHED PRODUCT';
  }

  getProductIcon(category: string): string {
    return category === 'RAW' ? 'inventory_2' : 'restaurant';
  }

  getStockStatus(product: InventoryProduct): string {
    if (product.currentStock <= 0) {
      return 'OUT OF STOCK';
    }

    if (product.currentStock <= 3) {
      return 'LOW STOCK';
    }

    return 'IN STOCK';
  }

  getStockClass(product: InventoryProduct): string {
    if (product.currentStock <= 0) {
      return 'out-of-stock';
    }

    if (product.currentStock <= 3) {
      return 'low-stock';
    }

    return 'in-stock';
  }
}
