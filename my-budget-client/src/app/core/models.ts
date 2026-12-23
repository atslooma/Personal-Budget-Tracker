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
