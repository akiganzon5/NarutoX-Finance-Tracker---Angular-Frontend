import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  WalletDetailsDto,
  WalletExpenseResponseDto,
  ExpenseCategoryDto,
  WalletPaymentMethodDto,
  WalletMemberBalanceDto,
  WalletPaymentResponseDto
} from '../model/wallet.models';

import { WalletService } from '../service/wallet.service';

@Component({
  selector: 'app-wallet-details',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './wallet-details.component.html',
  styleUrl: './wallet-details.component.scss'
})
export class WalletDetailsComponent implements OnInit {

  walletId = '';

  wallet: WalletDetailsDto | null = null;

  categories: ExpenseCategoryDto[] = [];
  paymentMethods: WalletPaymentMethodDto[] = [];

  loading = true;
  submitting = false;

  errorMessage = '';
  successMessage = '';

  paymentsExpanded = false;

  showExpenseModal = false;
  showPaymentModal = false;

  editingExpenseId: string | null = null;
  editingPaymentId: string | null = null;

  expenseForm!: FormGroup;
  paymentForm!: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private walletService: WalletService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.walletId = this.route.snapshot.paramMap.get('id') ?? '';

    this.initializeForms();
    this.loadWallet();
  }

  // --------------------------------------------------
  // FORM INITIALIZATION
  // --------------------------------------------------

  private initializeForms(): void {

    this.expenseForm = this.fb.group({
      categoryId: ['', Validators.required],
      expenseDate: [this.getTodayDate(), Validators.required],
      amount: [null, [
        Validators.required,
        Validators.min(0.01)
      ]],
      notes: ['']
    });

    this.paymentForm = this.fb.group({
      paidToUserId: ['', Validators.required],
      amount: [null, [
        Validators.required,
        Validators.min(0.01)
      ]],
      paymentMethod: ['', Validators.required],
      notes: ['']
    });
  }

  // --------------------------------------------------
  // LOAD WALLET
  // --------------------------------------------------

  loadWallet(): void {

    this.loading = true;
    this.errorMessage = '';

    this.walletService.getById(this.walletId).subscribe({
      next: (data) => {
        this.wallet = data;
        this.loading = false;

        if (this.isSharedWallet) {
          this.loadCategories();
          this.loadPaymentMethods();
        } else {
          this.loadCategories();
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load wallet details.';
      }
    });
  }

  private loadCategories(): void {

    this.walletService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: () => {
        this.errorMessage = 'Unable to load expense categories.';
      }
    });
  }

  private loadPaymentMethods(): void {

    this.walletService.getPaymentMethods().subscribe({
      next: (data) => {
        this.paymentMethods = data;
      },
      error: () => {
        this.errorMessage = 'Unable to load payment methods.';
      }
    });
  }

  // --------------------------------------------------
  // WALLET TYPE
  // --------------------------------------------------

  get isPersonalWallet(): boolean {
    return this.wallet?.walletType?.toUpperCase() === 'PERSONAL';
  }

  get isSharedWallet(): boolean {
    return this.wallet?.walletType?.toUpperCase() === 'SHARED';
  }

  // --------------------------------------------------
  // PERMISSIONS
  // --------------------------------------------------

  get canManageWallet(): boolean {

    if (!this.wallet) {
      return false;
    }

    // A personal wallet is private and returned only to its owner.
    if (this.isPersonalWallet) {
      return true;
    }

    // Backend DTO uses null for users who are not members.
    return this.wallet.currentUserNetPosition !== null
      && this.wallet.currentUserNetPosition !== undefined;
  }

  get canAddPayment(): boolean {
    return this.isSharedWallet && this.canManageWallet;
  }

  // --------------------------------------------------
  // ANALYTICS
  // --------------------------------------------------

  get budgetDisplay(): string {

    if (this.wallet?.budget === null || this.wallet?.budget === undefined) {
      return '-';
    }

    return this.formatCurrency(this.wallet.budget);
  }

  get remainingBudgetDisplay(): string {

    if (
      this.wallet?.budget === null ||
      this.wallet?.budget === undefined ||
      this.wallet.remainingBudget === null ||
      this.wallet.remainingBudget === undefined
    ) {
      return '-';
    }

    return this.formatCurrency(this.wallet.remainingBudget);
  }

  get totalExpensesDisplay(): string {

    return this.formatCurrency(this.wallet?.totalExpenses ?? 0);
  }

  // Debt Payment is the only category classified as Bank Payments.
  private readonly debtPaymentCategoryId =
    '10000000-0000-0000-0000-000000000012';

  get houseExpensesTotal(): number {
    return (this.wallet?.expenses ?? [])
      .filter(expense =>
        expense.categoryId?.toLowerCase() !== this.debtPaymentCategoryId
      )
      .reduce((total, expense) => total + Number(expense.amount || 0), 0);
  }

  get bankPaymentsTotal(): number {
    return (this.wallet?.expenses ?? [])
      .filter(expense =>
        expense.categoryId?.toLowerCase() === this.debtPaymentCategoryId
      )
      .reduce((total, expense) => total + Number(expense.amount || 0), 0);
  }

  get houseExpensesDisplay(): string {
    return this.formatCurrency(this.houseExpensesTotal);
  }

  get bankPaymentsDisplay(): string {
    return this.formatCurrency(this.bankPaymentsTotal);
  }

  get outstandingBalances(): WalletMemberBalanceDto[] {

    return this.wallet?.outstandingBalances ?? [];
  }

  // --------------------------------------------------
  // EXPENSES
  // --------------------------------------------------

  openAddExpense(): void {

    if (!this.canManageWallet) {
      return;
    }

    this.editingExpenseId = null;

    this.expenseForm.reset({
      categoryId: '',
      expenseDate: this.getTodayDate(),
      amount: null,
      notes: ''
    });

    this.showExpenseModal = true;
    this.errorMessage = '';
  }

  openEditExpense(expense: WalletExpenseResponseDto): void {

    if (!this.canManageWallet) {
      return;
    }

    this.editingExpenseId = expense.expenseId;

    this.expenseForm.reset({
      categoryId: expense.categoryId,
      expenseDate: this.formatDateForInput(expense.expenseDate),
      amount: expense.amount,
      notes: expense.notes ?? ''
    });

    this.showExpenseModal = true;
    this.errorMessage = '';
  }

  closeExpenseModal(): void {

    if (this.submitting) {
      return;
    }

    this.showExpenseModal = false;
    this.editingExpenseId = null;
    this.expenseForm.reset();
  }

  saveExpense(): void {

    if (!this.wallet || !this.canManageWallet || this.submitting) {
      return;
    }

    if (this.expenseForm.invalid) {
      this.expenseForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.expenseForm.value;

    const dto = {
      categoryId: formValue.categoryId,
      expenseDate: formValue.expenseDate,
      amount: Number(formValue.amount),
      notes: formValue.notes?.trim() || null
    };

    if (this.editingExpenseId) {

      this.walletService.updateExpense(
        this.wallet.walletId,
        this.editingExpenseId,
        dto
      ).subscribe({
        next: () => {
          this.submitting = false;
          this.showExpenseModal = false;
          this.editingExpenseId = null;
          this.successMessage = 'Expense updated successfully.';
          this.loadWallet();
        },
        error: (error) => {
          this.submitting = false;
          this.errorMessage =
            error?.error?.message ?? 'Unable to update expense.';
        }
      });

    } else {

      this.walletService.createExpense(
        this.wallet.walletId,
        dto
      ).subscribe({
        next: () => {
          this.submitting = false;
          this.showExpenseModal = false;
          this.successMessage = 'Expense added successfully.';
          this.loadWallet();
        },
        error: (error) => {
          this.submitting = false;
          this.errorMessage =
            error?.error?.message ?? 'Unable to add expense.';
        }
      });
    }
  }

  deleteExpense(expense: WalletExpenseResponseDto): void {

    if (!this.wallet || !this.canManageWallet) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete this ${expense.categoryName} expense?`
    );

    if (!confirmed) {
      return;
    }

    this.walletService.deleteExpense(
      this.wallet.walletId,
      expense.expenseId
    ).subscribe({
      next: () => {
        this.successMessage = 'Expense deleted successfully.';
        this.loadWallet();
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message ?? 'Unable to delete expense.';
      }
    });
  }

  // --------------------------------------------------
  // PAYMENTS
  // --------------------------------------------------

  openAddPayment(): void {

    if (!this.canAddPayment || !this.wallet) {
      return;
    }

    this.paymentForm.reset({
      paidToUserId: '',
      amount: null,
      paymentMethod: '',
      notes: ''
    });

    this.showPaymentModal = true;
    this.errorMessage = '';
  }

  openEditPayment(payment: WalletPaymentResponseDto): void {

    if (!this.canAddPayment || !this.wallet) {
      return;
    }

    this.editingPaymentId = payment.paymentId;

    this.paymentForm.reset({
      paidToUserId: payment.paidToUserId,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes ?? ''
    });

    this.showPaymentModal = true;
    this.errorMessage = '';
  }

  // --------------------------------------------------
  // RESET WALLET
  // --------------------------------------------------

  resetWallet(): void {
    if (!this.wallet || !this.canManageWallet || this.submitting) {
      return;
    }

    const warning = this.isSharedWallet
      ? `WARNING: This will permanently delete ALL expenses and payments/reimbursements in "${this.wallet.walletName}" for every member, and clear the wallet budget. The wallet, name, members and status will remain. This affects all shared members. Continue?`
      : `This will permanently delete all expenses in your Personal Wallet and clear its budget. The wallet itself will remain. Continue?`;

    if (!window.confirm(warning)) {
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.walletService.resetWallet(this.wallet.walletId).subscribe({
      next: () => {
        this.submitting = false;
        this.successMessage = 'Wallet reset successfully.';
        this.loadWallet();
      },
      error: (error) => {
        this.submitting = false;
        this.errorMessage = error?.error?.message ?? 'Unable to reset wallet.';
      }
    });
  }

  deletePayment(payment: WalletPaymentResponseDto): void {

    if (!this.wallet || !this.canAddPayment) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete this payment of ${this.formatCurrency(payment.amount)} from ${payment.paidByUserName} to ${payment.paidToUserName}?`
    );

    if (!confirmed) {
      return;
    }

    this.walletService.deletePayment(
      this.wallet.walletId,
      payment.paymentId
    ).subscribe({
      next: () => {
        this.successMessage = 'Payment deleted successfully.';
        this.loadWallet();
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message ?? 'Unable to delete payment.';
      }
    });
  }

  closePaymentModal(): void {

    if (this.submitting) {
      return;
    }

    this.showPaymentModal = false;
    this.editingPaymentId = null;
    this.paymentForm.reset();
  }

  savePayment(): void {

    if (!this.wallet || !this.canAddPayment || this.submitting) {
      return;
    }

    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.paymentForm.value;

    const dto = {
      paidToUserId: formValue.paidToUserId,
      amount: Number(formValue.amount),
      paymentMethod: formValue.paymentMethod,
      notes: formValue.notes?.trim() || null
    };

    const request = this.editingPaymentId
      ? this.walletService.updatePayment(
          this.wallet.walletId,
          this.editingPaymentId,
          dto
        )
      : this.walletService.createPayment(
          this.wallet.walletId,
          dto
        );

    const isEditing = !!this.editingPaymentId;

    request.subscribe({
      next: () => {
        this.submitting = false;
        this.showPaymentModal = false;
        this.editingPaymentId = null;
        this.successMessage = isEditing
          ? 'Payment updated successfully.'
          : 'Payment recorded successfully.';
        this.loadWallet();
      },
      error: (error) => {
        this.submitting = false;
        this.errorMessage =
          error?.error?.message ?? (this.editingPaymentId
            ? 'Unable to update payment.'
            : 'Unable to record payment.');
      }
    });
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  togglePayments(): void {
    this.paymentsExpanded = !this.paymentsExpanded;
  }

  goBack(): void {
    this.router.navigate(['/wallet']);
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  formatCurrency(value: number | null | undefined): string {

    if (value === null || value === undefined) {
      return '-';
    }

    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(value);
  }

  formatDate(value: string | null | undefined): string {

    if (!value) {
      return '-';
    }

    return new Date(value).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatDateForInput(value: string): string {

    if (!value) {
      return this.getTodayDate();
    }

    return value.substring(0, 10);
  }

  private getTodayDate(): string {

    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  trackByExpense(
    index: number,
    expense: WalletExpenseResponseDto
  ): string {
    return expense.expenseId;
  }

  trackByMember(
    index: number,
    member: WalletMemberBalanceDto
  ): string {
    return member.userId;
  }

  trackByPayment(
    index: number,
    payment: WalletPaymentResponseDto
  ): string {
    return payment.paymentId;
  }
  
  get paymentRecipients() {
  const currentUsername = this.authService.getUsername();

  return (this.wallet?.members ?? []).filter(
    member => member.userName !== currentUsername
  );
}

}
