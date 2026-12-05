import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { CommonModule } from '@angular/common';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [MatIconModule, CommonModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss'
})
export class TopbarComponent {
  pageTitle = 'Dashboard';
  username = '';
  showUserMenu = false;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    this.username = this.authService.getUsername() || 'User';

    this.updatePageTitle(this.router.url);

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(event => {
        this.updatePageTitle(
          (event as NavigationEnd).urlAfterRedirects
        );
        this.showUserMenu = false;
      });
  }

  private updatePageTitle(url: string): void {
    if (url.startsWith('/inventory/')) {
      this.pageTitle = 'Product Details';
    } else if (url.startsWith('/inventory')) {
      this.pageTitle = 'Inventory';
    } else if (url.startsWith('/purchase-receipts')) {
      this.pageTitle = 'Purchase Receipts';
    } else if (url.startsWith('/dashboard')) {
      this.pageTitle = 'Dashboard';
    } else {
      this.pageTitle = 'NarutoX';
    }
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  logout(): void {
    this.authService.logout();
    this.showUserMenu = false;
    this.router.navigate(['/login']);
  }
}