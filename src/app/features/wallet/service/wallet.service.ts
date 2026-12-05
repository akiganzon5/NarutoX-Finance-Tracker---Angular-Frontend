import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

import {
  CreateWalletDto,
  UpdateWalletDto,
  UpdatePersonalWalletBudgetDto,
  CreateExpenseDto,
  CreateWalletPaymentDto,
  WalletResponseDto,
  WalletDetailsDto,
  WalletExpenseResponseDto,
  WalletPaymentResponseDto,
  ExpenseCategoryDto,
  WalletPaymentMethodDto,
  UserDto
} from '../model/wallet.models';

@Injectable({
  providedIn: 'root'
})
export class WalletService {

  private readonly endpoint = 'Wallet';

  constructor(private api: ApiService) {}

  // GET ALL VISIBLE WALLETS
  getAll(): Observable<WalletResponseDto[]> {
    return this.api.get<WalletResponseDto[]>(this.endpoint);
  }

  // GET WALLET DETAILS
  getById(walletId: string): Observable<WalletDetailsDto> {
    return this.api.get<WalletDetailsDto>(
      `${this.endpoint}/${walletId}`
    );
  }

  // GET PREDEFINED EXPENSE CATEGORIES
  getCategories(): Observable<ExpenseCategoryDto[]> {
    return this.api.get<ExpenseCategoryDto[]>(
      `${this.endpoint}/categories`
    );
  }

  // GET PREDEFINED PAYMENT METHODS
  getPaymentMethods(): Observable<WalletPaymentMethodDto[]> {
    return this.api.get<WalletPaymentMethodDto[]>(
      `${this.endpoint}/payment-methods`
    );
  }

  // CREATE SHARED WALLET
  createSharedWallet(dto: CreateWalletDto): Observable<WalletDetailsDto> {
    return this.api.post<WalletDetailsDto>(
      `${this.endpoint}/shared`,
      dto
    );
  }

  // UPDATE SHARED WALLET
  updateSharedWallet(
    walletId: string,
    dto: UpdateWalletDto
  ): Observable<WalletDetailsDto> {
    return this.api.put<WalletDetailsDto>(
      `${this.endpoint}/${walletId}/shared`,
      dto
    );
  }

  // DEACTIVATE SHARED WALLET
  deactivateSharedWallet(walletId: string): Observable<void> {
    return this.api.delete<void>(
      `${this.endpoint}/${walletId}`
    );
  }

  // UPDATE PERSONAL WALLET BUDGET
  updatePersonalBudget(
    walletId: string,
    dto: UpdatePersonalWalletBudgetDto
  ): Observable<WalletResponseDto> {
    return this.api.put<WalletResponseDto>(
      `${this.endpoint}/${walletId}/personal-budget`,
      dto
    );
  }

  // CREATE EXPENSE
  createExpense(
    walletId: string,
    dto: CreateExpenseDto
  ): Observable<WalletExpenseResponseDto> {
    return this.api.post<WalletExpenseResponseDto>(
      `${this.endpoint}/${walletId}/expenses`,
      dto
    );
  }

  // UPDATE EXPENSE
  updateExpense(
    walletId: string,
    expenseId: string,
    dto: CreateExpenseDto
  ): Observable<WalletExpenseResponseDto> {
    return this.api.put<WalletExpenseResponseDto>(
      `${this.endpoint}/${walletId}/expenses/${expenseId}`,
      dto
    );
  }

  // DELETE EXPENSE
  deleteExpense(
    walletId: string,
    expenseId: string
  ): Observable<void> {
    return this.api.delete<void>(
      `${this.endpoint}/${walletId}/expenses/${expenseId}`
    );
  }

  // RECORD REIMBURSEMENT PAYMENT
  createPayment(
    walletId: string,
    dto: CreateWalletPaymentDto
  ): Observable<WalletPaymentResponseDto> {
    return this.api.post<WalletPaymentResponseDto>(
      `${this.endpoint}/${walletId}/payments`,
      dto
    );
  }

  // UPDATE REIMBURSEMENT PAYMENT
  updatePayment(
    walletId: string,
    paymentId: string,
    dto: CreateWalletPaymentDto
  ): Observable<WalletPaymentResponseDto> {
    return this.api.put<WalletPaymentResponseDto>(
      `${this.endpoint}/${walletId}/payments/${paymentId}`,
      dto
    );
  }

  // DELETE REIMBURSEMENT PAYMENT
  deletePayment(
    walletId: string,
    paymentId: string
  ): Observable<void> {
    return this.api.delete<void>(
      `${this.endpoint}/${walletId}/payments/${paymentId}`
    );
  }

  // GET USERS
  getUsers(): Observable<UserDto[]> {
    return this.api.get<UserDto[]>('Auth/users');
  }

  // RESET WALLET (PERSONAL OR SHARED)
    resetWallet(walletId: string): Observable<void> {
    return this.api.post<void>(
        `${this.endpoint}/${walletId}/reset`,
        {}
    );
    }
}


