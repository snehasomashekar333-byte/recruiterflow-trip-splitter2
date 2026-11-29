import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Expense, Member } from '../../types/expense';
import { getSampleMembers, loadExpenses } from '../../utils/storage';

export interface ExpensesState {
  members: Member[];
  expenses: Expense[];
}

export function createInitialExpensesState(): ExpensesState {
  return {
    members: getSampleMembers(),
    expenses: loadExpenses(),
  };
}

const initialState: ExpensesState = createInitialExpensesState();

const expenseSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    addExpense(state, action: PayloadAction<Expense>) {
      state.expenses.push(action.payload);
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter(
        (expense) => expense.id !== action.payload,
      );
    },
  },
});

export const { addExpense, deleteExpense } = expenseSlice.actions;
export default expenseSlice.reducer;
