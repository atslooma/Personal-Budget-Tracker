// نماذج البيانات كما يرسلها الـ API

export type TransactionType = 'Income' | 'Expense';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  age: number | null;
  employmentStatus: string | null;
  customJobTitle: string | null;
}

export interface Profile {
  email: string;
  fullName: string;
  age: number | null;
  employmentStatus: string | null;
  customJobTitle: string | null;
}

export interface Category {
  id: number;
  name: string;
  nameEn: string | null;
  type: TransactionType;
  icon: string;
  defaultKey: string | null;
  transactionCount: number;
}

export interface SaveCategoryRequest {
  name: string;
  nameEn: string | null;
  type: TransactionType;
  icon: string;
}

export interface Transaction {
  id: number;
  amount: number;
  type: TransactionType;
  description: string;
  date: string;
  categoryId: number;
  categoryName: string;
  categoryNameEn: string | null;
  categoryIcon: string;
  categoryDefaultKey: string | null;
}

export interface SaveTransactionRequest {
  amount: number;
  type: TransactionType;
  description: string;
  date: string; // yyyy-MM-dd
  categoryId: number;
}

export interface Dashboard {
  year: number;
  month: number;
  currentBalance: number;
  thisMonthNet: number;
  totalIncome: number;
  totalExpenses: number;
  savingsRate: number;
  goalsSavedAmount: number;
  goalsCount: number;
  circlesBalance: number;
  circlesCount: number;
  nextCirclePayoutMonth: string | null;
  nextCirclePayoutCircleName: string | null;
  monthly: {
    income: number;
    expenses: number;
    net: number;
    dailyAverageExpense: number;
    daysCounted: number;
    previousMonthExpenses: number;
    expenseChangePercent: number | null;
  };
  expensesByCategory: {
    categoryId: number;
    name: string;
    nameEn: string | null;
    icon: string;
    defaultKey: string | null;
    amount: number;
    percentage: number;
    transactionsCount: number;
  }[];
  categoriesCount: number;
  transactionsCount: number;
  goals: {
    id: number;
    name: string;
    icon: string;
    defaultKey: string | null;
    targetAmount: number;
    savedAmount: number;
    percentage: number;
  }[];
}

export interface SavingsGoal {
  id: number;
  name: string;
  icon: string;
  defaultKey: string | null;
  targetAmount: number;
  savedAmount: number;
  remainingAmount: number;
  percentage: number;
  isCompleted: boolean;
  targetDate: string | null;
  createdAt: string;
}

export interface GoalContribution {
  id: number;
  amount: number; // موجب = إيداع، سالب = سحب
  type: 'Deposit' | 'Withdraw';
  date: string;
  note: string | null;
}

export interface SavingsGoalDetails extends SavingsGoal {
  contributions: GoalContribution[];
}

export interface SuggestedGoal {
  defaultKey: string;
  name: string;
  icon: string;
}

export interface SaveGoalRequest {
  name: string | null;
  icon: string | null;
  targetAmount: number;
  targetDate: string | null;
  defaultKey: string | null;
}

export interface ContributionRequest {
  type: 'Deposit' | 'Withdraw';
  amount: number;
  date: string;
  note: string | null;
}

// ===== الجمعيات =====
export type CirclePaymentStatus = 'Paid' | 'Upcoming' | 'Grace' | 'Late';

export interface SavingsCircleSummary {
  id: number;
  name: string;
  monthlyAmount: number;
  membersCount: number;
  payoutAmount: number;
  startMonth: string;
  currentMonthNumber: number;
  receivedCount: number;
  lateCount: number;
  isCompleted: boolean;
  myPayoutMonth: string | null;
  myPayoutReceived: boolean;
  myBalance: number;
}

export interface CircleMember {
  id: number;
  name: string;
  phoneNumber: string | null;
  payoutOrder: number;
  payoutMonth: string;
  isMe: boolean;
  payoutReceivedDate: string | null;
  isLocked: boolean;
  paidMonthsCount: number;
}

export interface CircleMonth {
  monthNumber: number;
  month: string;
  dueDate: string;
  graceEndDate: string;
  recipientMemberId: number;
  recipientName: string;
  payoutReceived: boolean;
  paidCount: number;
  payments: {
    memberId: number;
    memberName: string;
    status: CirclePaymentStatus;
    paymentId: number | null;
    paidDate: string | null;
  }[];
}

export interface SavingsCircleDetails extends SavingsCircleSummary {
  paymentDueDay: number;
  gracePeriodDays: number;
  isStructureLocked: boolean;
  totalCollected: number;
  totalPaidOut: number;
  uncollectedAmount: number;
  myPaid: number;
  myReceived: number;
  members: CircleMember[];
  months: CircleMonth[];
  warnings: string[];
}

export interface CircleMemberInput {
  id: number | null;
  name: string;
  phoneNumber: string | null;
  payoutOrder: number;
  isMe: boolean;
}

export interface SaveCircleRequest {
  name: string;
  monthlyAmount: number;
  startMonth: string; // yyyy-MM-01
  paymentDueDay: number;
  gracePeriodDays: number;
  members: CircleMemberInput[];
}
