import { configureStore } from '@reduxjs/toolkit';
import expenseReducer, {
  type ExpensesState,
} from '../features/expenses/expenseSlice';
import { saveExpenses } from '../utils/storage';

export function createAppStore(preloadedExpensesState?: ExpensesState) {
  const store = configureStore({
    reducer: {
      expenses: expenseReducer,
    },
    preloadedState: preloadedExpensesState
      ? { expenses: preloadedExpensesState }
      : undefined,
  });

  let previousExpenses = store.getState().expenses.expenses;
  store.subscribe(() => {
    const currentExpenses = store.getState().expenses.expenses;
    if (currentExpenses !== previousExpenses) {
      previousExpenses = currentExpenses;
      saveExpenses(currentExpenses);
    }
  });

  return store;
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
