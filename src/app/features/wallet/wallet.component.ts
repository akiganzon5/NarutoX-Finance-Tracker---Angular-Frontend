import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';

import {
  CreateWalletDto,
  UpdateWalletDto,
  UpdatePersonalWalletBudgetDto,
  WalletResponseDto,
  WalletDetailsDto,
  WalletMemberDto,
  UserDto
} from './model/wallet.models';

import { WalletService } from './service/wallet.service';

function whitespaceValidator(
  control: AbstractControl
): ValidationErrors | null {
  const value = control.value;

  if (typeof value !== 'string' || value.trim().length === 0) {
    return { whitespace: true };
  }

  return null;
}

@Component({
  selector: 'app-wallet',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './wallet.component.html',
  styleUrl: './wallet.component.scss'
})
export class WalletComponent implements OnInit {

  wallets: WalletResponseDto[] = [];
  users: UserDto[] = [];
  selectedMemberIds: string[] = [];
  walletMembers: WalletMemberDto[] = [];

  loading = false;
  loadingUsers = false;
  saving = false;
  checkingDeactivate = false;

  showMemberPicker = false;

  errorMessage = '';
  userError = '';
  modalError = '';
  actionMessage = '';

  modalMode: 'create' | 'edit' | 'personal-budget' | null = null;
  editingWallet: WalletResponseDto | null = null;

  actionWalletId: string | null = null;

  walletForm = new FormGroup({
    walletName: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        whitespaceValidator,
        Validators.maxLength(150)
      ]
    }),
    budget: new FormControl<number | null>(null, [
      Validators.min(0)
    ])
  });

  personalBudgetForm = new FormGroup({
    budget: new FormControl<number | null>(null, [
      Validators.min(0)
    ])
  });

  constructor(
    private walletService: WalletService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadWallets();
  }

  // LOAD WALLETS
  loadWallets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.walletService.getAll().subscribe({
      next: (wallets) => {
        this.wallets = wallets;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading wallets:', error);
        this.errorMessage = 'Failed to load wallets. Please try again.';
        this.loading = false;
      }
    });
  }

  // PERSONAL WALLET
  get personalWallet(): WalletResponseDto | undefined {
    return this.wallets.find(
      wallet => wallet.walletType.toUpperCase() === 'PERSONAL'
    );
  }

  // SHARED WALLETS
  get sharedWallets(): WalletResponseDto[] {
    return this.wallets.filter(
      wallet => wallet.walletType.toUpperCase() === 'SHARED'
    );
  }

  // OPEN WALLET DETAILS
  openWallet(wallet: WalletResponseDto): void {
    window.location.href = `/wallet/${wallet.walletId}`;
  }

  // CREATE SHARED WALLET
  addSharedWallet(): void {
    if (this.saving) {
      return;
    }

    this.resetWalletForm();
    this.modalMode = 'create';
    this.editingWallet = null;
    this.showMemberPicker = false;
    this.loadUsers();
  }

  // EDIT SHARED WALLET
  editWallet(wallet: WalletResponseDto): void {
    if (this.saving) {
      return;
    }

    this.resetWalletForm();

    this.modalMode = 'edit';
    this.editingWallet = wallet;
    this.showMemberPicker = false;

    this.walletForm.patchValue({
      walletName: wallet.walletName,
      budget: wallet.budget
    });

    this.loadUsers(wallet.walletId);
  }

  // LOAD USERS FOR WALLET FORM
  loadUsers(walletId?: string): void {
    this.loadingUsers = true;
    this.userError = '';

    this.walletService.getUsers().subscribe({
      next: (users) => {
        this.users = users;

        if (walletId && this.editingWallet) {
          this.walletService.getById(walletId).subscribe({
            next: (details) => {
              this.walletMembers = details.members ?? [];
              this.selectedMemberIds = this.walletMembers
                .map(member => member.userId);

              this.loadingUsers = false;
            },
            error: () => {
              this.userError = 'Unable to load wallet members.';
              this.loadingUsers = false;
            }
          });
        } else {
          this.selectedMemberIds = [];
          this.walletMembers = [];
          this.loadingUsers = false;
        }
      },
      error: () => {
        this.userError = 'Unable to load users.';
        this.loadingUsers = false;
      }
    });
  }

  // RETRY USERS
  retryLoadUsers(): void {
    this.loadUsers(this.editingWallet?.walletId);
  }

  // OPEN / CLOSE MEMBER PICKER
  toggleMemberPicker(): void {
    if (this.saving || this.modalMode !== 'create') {
      return;
    }

    this.showMemberPicker = !this.showMemberPicker;
  }

  // MEMBER SELECTION
  toggleMember(userId: string): void {
    if (this.saving || this.modalMode === 'edit') {
      return;
    }

    if (this.selectedMemberIds.includes(userId)) {
      this.selectedMemberIds = this.selectedMemberIds.filter(
        id => id !== userId
      );
    } else {
      this.selectedMemberIds = [
        ...this.selectedMemberIds,
        userId
      ];
    }
  }

  getMemberName(userId: string): string {
    return this.walletMembers.find(
      member => member.userId === userId
    )?.userName
      ?? this.users.find(
        user => user.userId === userId
      )?.userName
      ?? 'Unknown user';
  }

  isSelected(userId: string): boolean {
    return this.selectedMemberIds.includes(userId);
  }

  // SUBMIT CREATE / EDIT
  submitWallet(): void {
    if (this.saving || this.loadingUsers) {
      return;
    }

    const nameControl = this.walletForm.controls.walletName;

    nameControl.setValue(nameControl.value.trim());

    if (this.walletForm.invalid) {
      this.walletForm.markAllAsTouched();
      return;
    }

    this.modalError = '';
    this.saving = true;

    const budgetValue = this.walletForm.controls.budget.value;

    const payload: CreateWalletDto = {
      walletName: nameControl.value,
      budget: budgetValue === null || budgetValue === undefined
        ? null
        : budgetValue,
      memberIds: [...this.selectedMemberIds]
    };

    if (this.modalMode === 'edit' && this.editingWallet) {
      const dto: UpdateWalletDto = payload;

      this.walletService.updateSharedWallet(
        this.editingWallet.walletId,
        dto
      ).subscribe({
        next: () => {
          this.saving = false;
          this.closeModal();
          this.loadWallets();
        },
        error: (error) => {
          this.saving = false;
          this.modalError =
            error?.error?.message ??
            error?.error?.title ??
            'Unable to update shared wallet. Please try again.';
        }
      });

      return;
    }

    this.walletService.createSharedWallet(payload).subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.loadWallets();
      },
      error: (error) => {
        this.saving = false;
        this.modalError =
          error?.error?.message ??
          error?.error?.title ??
          'Unable to create shared wallet. Please try again.';
      }
    });
  }

  // EDIT PERSONAL BUDGET
  editPersonalBudget(wallet: WalletResponseDto): void {
    this.editingWallet = wallet;
    this.modalMode = 'personal-budget';
    this.modalError = '';

    this.personalBudgetForm.reset({
      budget: wallet.budget
    });
  }

  // SAVE PERSONAL BUDGET
  savePersonalBudget(): void {
    if (this.saving || !this.editingWallet) {
      return;
    }

    if (this.personalBudgetForm.invalid) {
      this.personalBudgetForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.modalError = '';

    const dto: UpdatePersonalWalletBudgetDto = {
      budget: this.personalBudgetForm.controls.budget.value
    };

    this.walletService.updatePersonalBudget(
      this.editingWallet.walletId,
      dto
    ).subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.loadWallets();
      },
      error: (error) => {
        this.saving = false;
        this.modalError =
          error?.error?.message ??
          error?.error?.title ??
          'Unable to update personal budget.';
      }
    });
  }

  // DEACTIVATE SHARED WALLET
  deactivateWallet(wallet: WalletResponseDto): void {
    if (this.saving || this.checkingDeactivate) {
      return;
    }

    this.actionMessage = '';
    this.checkingDeactivate = true;

    this.walletService.getById(wallet.walletId).subscribe({
      next: (details: WalletDetailsDto) => {
        this.checkingDeactivate = false;

        const hasOutstandingBalances =
          (details.outstandingBalances ?? []).some(balance =>
            Math.abs(balance.netPosition) > 0.005 ||
            balance.amountToPay > 0.005 ||
            balance.amountToReceive > 0.005
          );

        if (hasOutstandingBalances) {
          this.actionMessage =
            `Cannot deactivate "${wallet.walletName}". ` +
            'There are still outstanding member balances. ' +
            'Settle the balances first.';

          return;
        }

        const confirmed = window.confirm(
          `Are you sure you want to deactivate "${wallet.walletName}"?`
        );

        if (!confirmed) {
          return;
        }

        this.walletService.deactivateSharedWallet(
          wallet.walletId
        ).subscribe({
          next: () => {
            this.actionMessage =
              `"${wallet.walletName}" has been deactivated.`;
            this.loadWallets();
          },
          error: (error) => {
            console.error('Error deactivating wallet:', error);
            this.actionMessage =
              error?.error?.message ??
              error?.error?.title ??
              'Unable to deactivate wallet.';
          }
        });
      },
      error: (error) => {
        console.error('Unable to verify wallet balances:', error);
        this.checkingDeactivate = false;
        this.actionMessage =
          'Unable to verify outstanding balances. ' +
          'The wallet was not deactivated.';
      }
    });
  }

  // SHARED WALLET BALANCE DISPLAY
  getDisplayPosition(wallet: WalletResponseDto): number | null {
    if (wallet.currentUserNetPosition === null) {
      return null;
    }

    return wallet.currentUserNetPosition * -1;
  }

  getAmountToReceive(wallet: WalletResponseDto): number | null {
    const position = this.getDisplayPosition(wallet);
    return position === null ? null : Math.max(position, 0);
  }

  getAmountToPay(wallet: WalletResponseDto): number | null {
    const position = this.getDisplayPosition(wallet);
    return position === null ? null : Math.max(-position, 0);
  }

  isWalletSettled(wallet: WalletResponseDto): boolean {
    const position = this.getDisplayPosition(wallet);
    return position !== null && Math.abs(position) < 0.005;
  }

  // CLOSE MODAL
  closeModal(): void {
    if (this.saving) {
      return;
    }

    this.modalMode = null;
    this.editingWallet = null;
    this.selectedMemberIds = [];
    this.walletMembers = [];
    this.users = [];
    this.showMemberPicker = false;
    this.modalError = '';
    this.userError = '';
    this.actionMessage = '';

    this.resetWalletForm();
    this.personalBudgetForm.reset();
  }

  // RESET WALLET FORM
  private resetWalletForm(): void {
    this.walletForm.reset({
      walletName: '',
      budget: null
    });

    this.walletForm.markAsPristine();
    this.walletForm.markAsUntouched();
  }
}