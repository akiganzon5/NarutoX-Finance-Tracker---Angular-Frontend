
import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { authGuard } from './core/guards/auth.guard';
import { LoginComponent } from './core/auth/login/login.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // Dashboard
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component')
            .then(m => m.DashboardComponent)
      },

      // Inventory
      {
        path: 'inventory',
        loadComponent: () =>
          import('./features/inventory/inventory.component')
            .then(m => m.InventoryComponent)
      },
      {
        path: 'inventory/new',
        loadComponent: () =>
          import('./features/inventory/product-form/product-form.component')
            .then(m => m.ProductFormComponent)
      },
      {
        path: 'inventory/:id/edit',
        loadComponent: () =>
          import('./features/inventory/product-form/product-form.component')
            .then(m => m.ProductFormComponent)
      },
      {
        path: 'inventory/:id',
        loadComponent: () =>
          import('./features/inventory/product-details/product-details.component')
            .then(m => m.ProductDetailsComponent)
      },

      // Purchase Receipts
      {
        path: 'purchase-receipts',
        loadComponent: () =>
          import('./features/purchase-receipts/purchase-receipts.component')
            .then(m => m.PurchaseReceiptsComponent)
      },
      {
        path: 'purchase-receipts/new',
        loadComponent: () =>
          import('./features/purchase-receipts/purchase-receipt-form/purchase-receipt-form.component')
            .then(m => m.PurchaseReceiptFormComponent)
      },
      {
        path: 'purchase-receipts/:id/edit',
        loadComponent: () =>
          import('./features/purchase-receipts/purchase-receipt-form/purchase-receipt-form.component')
            .then(m => m.PurchaseReceiptFormComponent)
      },
      {
        path: 'purchase-receipts/:id',
        loadComponent: () =>
          import('./features/purchase-receipts/purchase-receipt-details/purchase-receipt-details.component')
            .then(m => m.PurchaseReceiptDetailsComponent)
      },

      // Production
      {
        path: 'production',
        loadComponent: () =>
          import('./features/production/production.component')
            .then(m => m.ProductionComponent)
      },
      {
        path: 'production/new',
        loadComponent: () =>
          import('./features/production/production-form/production-form.component')
            .then(m => m.ProductionFormComponent)
      },
      {
        path: 'production/edit/:id',
        loadComponent: () =>
          import('./features/production/production-form/production-form.component')
            .then(m => m.ProductionFormComponent)
      },
      {
        path: 'production/:id',
        loadComponent: () =>
          import('./features/production/production-details/production-details.component')
            .then(m => m.ProductionDetailsComponent)
      },

      // Releases
      {
        path: 'releases',
        loadComponent: () =>
          import('./features/releases/releases.component')
            .then(m => m.ReleasesComponent)
      },
      {
        path: 'releases/new',
        loadComponent: () =>
          import('./features/releases/release-form/release-form.component')
            .then(m => m.ReleaseFormComponent)
      },
      {
        path: 'releases/:id',
        loadComponent: () =>
          import('./features/releases/release-details/release-details.component')
            .then(m => m.ReleaseDetailsComponent)
      },

      // Wallet
      {
        path: 'wallet',
        loadComponent: () =>
          import('./features/wallet/wallet.component')
            .then(m => m.WalletComponent)
      },
      {
        path: 'wallet/new',
        loadComponent: () =>
          import('./features/wallet/wallet-form/wallet-form.component')
            .then(m => m.WalletFormComponent)
      },
      {
        path: 'wallet/:id',
        loadComponent: () =>
          import('./features/wallet/wallet-details/wallet-details.component')
            .then(m => m.WalletDetailsComponent)
      }
    ]
  },

  { path: '**', redirectTo: 'dashboard' }
];
