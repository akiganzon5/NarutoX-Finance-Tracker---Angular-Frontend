import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  expiresAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenKey = 'narutox_token';
  private readonly usernameKey = 'narutox_username';
  private readonly expiryKey = 'narutox_expires_at';

  constructor(private api: ApiService) {}

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>('auth/login', credentials)
      .pipe(
        tap(response => {
          sessionStorage.setItem(this.tokenKey, response.token);
          sessionStorage.setItem(this.usernameKey, response.username);
          sessionStorage.setItem(this.expiryKey, response.expiresAt);
        })
      );
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  getUsername(): string | null {
    return sessionStorage.getItem(this.usernameKey);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    const expiresAt = sessionStorage.getItem(this.expiryKey);

    if (!token || !expiresAt) {
      return false;
    }

    if (new Date(expiresAt).getTime() <= Date.now()) {
      this.logout();
      return false;
    }

    return true;
  }

  logout(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.usernameKey);
    sessionStorage.removeItem(this.expiryKey);
  }
}