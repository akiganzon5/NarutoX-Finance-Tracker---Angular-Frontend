
export interface CreateWalletDto {
  walletName: string;
  budget: number | null;
  memberIds: string[];
}

export interface UpdateWalletDto {
  walletName: string;
  budget: number | null;
  memberIds: string[];
}

export interface UpdatePersonalWalletBudgetDto {
  budget: number | null;
}

export interface CreateExpenseDto {
  categoryId: string;
  expenseDate: string;
  amount: number;
  notes?: string | null;
}

export interface CreateWalletPaymentDto {
  paidToUserId: string;
  amount: number;
  paymentMethod: string;
  notes?: string | null;
}

// Wallet card / summary
export interface WalletResponseDto {
  walletId: string;
  walletName: string;
  walletType: string;
  budget: number | null;
  totalExpenses: number;
  remainingBudget: number | null;
  expenseCount: number;
  memberCount: number;
  currentUserNetPosition: number | null;
  createdAt: string;
}

// Wallet details
export interface WalletDetailsDto extends WalletResponseDto {
  members: WalletMemberDto[];
  expenses: WalletExpenseResponseDto[];
  payments: WalletPaymentResponseDto[];
  outstandingBalances: WalletMemberBalanceDto[];
}

export interface WalletMemberDto {
  userId: string;
  userName: string;
  joinedOn: string;
}

export interface WalletMemberBalanceDto {
  userId: string;
  userName: string;
  netPosition: number;
  amountToPay: number;
  amountToReceive: number;
}

export interface WalletExpenseResponseDto {
  expenseId: string;
  walletId: string;
  categoryId: string;
  categoryName: string;
  expenseDate: string;
  amount: number;
  notes: string | null;
  coveredByUserId: string;
  coveredByUserName: string;
  createdAt: string;
}

export interface WalletPaymentResponseDto {
  paymentId: string;
  walletId: string;
  paidByUserId: string;
  paidByUserName: string;
  paidToUserId: string;
  paidToUserName: string;
  amount: number;
  paymentMethod: string;
  notes: string | null;
  createdAt: string;
}

// Predefined expense categories
export interface ExpenseCategoryDto {
  categoryId: string;
  categoryName: string;
}

// Predefined payment methods
export interface WalletPaymentMethodDto {
  code: string;
  name: string;
}


export interface UserDto {
  userId: string;
  userName: string;
}


