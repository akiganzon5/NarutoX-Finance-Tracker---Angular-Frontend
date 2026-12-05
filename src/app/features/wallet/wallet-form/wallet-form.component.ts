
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
import { Router } from '@angular/router';

import { CreateWalletDto, UserDto } from '../model/wallet.models';
import { WalletService } from '../service/wallet.service';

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
  selector: 'app-wallet-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './wallet-form.component.html',
  styleUrl: './wallet-form.component.scss'
})
export class WalletFormComponent implements OnInit {

  users: UserDto[] = [];
  selectedMemberIds: string[] = [];

  loadingUsers = false;
  submitting = false;

  userError = '';
  submitError = '';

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

  constructor(
    private walletService: WalletService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  // LOAD AVAILABLE USERS
  loadUsers(): void {
    this.loadingUsers = true;
    this.userError = '';

    this.walletService.getUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.loadingUsers = false;
      },
      error: () => {
        this.userError = 'Unable to load users.';
        this.loadingUsers = false;
      }
    });
  }

  // TOGGLE MEMBER SELECTION
  toggleMember(userId: string): void {
    if (this.submitting) {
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

  // CHECK IF USER IS SELECTED
  isSelected(userId: string): boolean {
    return this.selectedMemberIds.includes(userId);
  }

  // CREATE SHARED WALLET
  submit(): void {
    if (this.submitting) {
      return;
    }

    this.walletForm.controls.walletName.setValue(
      this.walletForm.controls.walletName.value.trim()
    );

    if (this.walletForm.invalid) {
      this.walletForm.markAllAsTouched();
      return;
    }

    this.submitError = '';
    this.submitting = true;

    const budgetValue = this.walletForm.controls.budget.value;

    const dto: CreateWalletDto = {
      walletName: this.walletForm.controls.walletName.value,
      budget: budgetValue === null || budgetValue === undefined
        ? null
        : budgetValue,
      memberIds: [...this.selectedMemberIds]
    };

    this.walletService.createSharedWallet(dto).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/wallet']);
      },
      error: (error) => {
        this.submitting = false;

        this.submitError =
          error?.error?.message ??
          error?.error?.title ??
          'Unable to create shared wallet. Please try again.';
      }
    });
  }

  // CANCEL
  cancel(): void {
    if (this.submitting) {
      return;
    }

    this.router.navigate(['/wallet']);
  }
}
