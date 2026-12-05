import { ProductList } from './product-list.model';

export interface InventorySummary {
  totalActiveProducts: number;
  totalRawMaterialProducts: number;
  totalFinishedProducts: number;
  products: ProductList[];
}