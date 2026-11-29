import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { ExpenseForm } from '../components/ExpenseForm';
import { addExpense } from '../features/expenses/expenseSlice';
import type { Expense } from '../types/expense';

export function AddExpensePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const members = useAppSelector((state) => state.expenses.members);

  const handleSubmitExpense = (expense: Expense) => {
    dispatch(addExpense(expense));
    void navigate('/', { state: { toast: 'Expense added successfully' } });
  };

  const handleCancel = () => {
    void navigate('/');
  };

  return (
    <div className="page-stack page-narrow">
      <section className="page-header">
        <div>
          <h1 className="page-title">Add Expense</h1>
          <p className="page-subtitle">
            Record a shared expense and choose how to split it among members.
          </p>
        </div>
      </section>

      <ExpenseForm
        members={members}
        onSubmitExpense={handleSubmitExpense}
        onCancel={handleCancel}
      />
    </div>
  );
}
