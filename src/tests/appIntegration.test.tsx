import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { createAppStore } from '../app/store';
import { createInitialExpensesState } from '../features/expenses/expenseSlice';
import { EXPENSES_STORAGE_KEY } from '../utils/storage';

function renderApp(initialPath = '/') {
  const store = createAppStore(createInitialExpensesState());
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </Provider>,
    ),
  };
}

describe('Trip Splitter application flows', () => {
  it('renders dashboard balances, summary, and expenses in descending date order', () => {
    renderApp('/');

    expect(
      screen.getByRole('heading', { name: 'Trip Splitter' }),
    ).toBeInTheDocument();
    const summarySection = screen.getByLabelText('Expense summary');
    expect(within(summarySection).getByText('Total expenses')).toBeInTheDocument();
    expect(within(summarySection).getByText('₹42,249.99')).toBeInTheDocument();

    // Check 5 members' balance cards
    expect(screen.getByText('Gets back ₹18,554.20')).toBeInTheDocument();
    expect(screen.getByText('Owes ₹3,695.78')).toBeInTheDocument();
    expect(screen.getByText('Gets back ₹554.08')).toBeInTheDocument();
    expect(screen.getByText('Owes ₹8,112.50')).toBeInTheDocument();
    expect(screen.getByText('Owes ₹7,300.00')).toBeInTheDocument();

    // Descending date order check: Airport cab (2026-03-15) should appear before Villa booking (2026-03-12)
    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Airport cab');
    expect(rows[1]).toHaveTextContent('Percentages, 3 people');
    expect(rows[rows.length - 1]).toHaveTextContent('Villa booking');
    expect(rows[rows.length - 1]).toHaveTextContent('Equally, 5 people');
  });

  it('filters expenses by category and allows clearing empty category filter', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const categorySelect = screen.getByLabelText('Category');
    await user.selectOptions(categorySelect, 'Food');

    expect(screen.getByText('Beach shack dinner')).toBeInTheDocument();
    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 2 expenses/i)).toBeInTheDocument();

    await user.selectOptions(categorySelect, 'Other');
    expect(screen.getByText('No Other expenses')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(screen.getByText('Villa booking')).toBeInTheDocument();
  });

  it('displays all applicable validation errors on invalid form submission without saving', async () => {
    const user = userEvent.setup();
    const { store } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Amount (₹)'), '-50');
    const dateInput = screen.getByLabelText('Date');
    await user.clear(dateInput);
    await user.type(dateInput, '2099-01-01');
    // Uncheck all members in equal split
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    await user.click(screen.getByRole('button', { name: 'Save Expense' }));

    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(
      screen.getByText('Amount must be more than ₹0'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Date cannot be in the future'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Select at least one member to split equally'),
    ).toBeInTheDocument();
    expect(store.getState().expenses.expenses).toHaveLength(6);
  });

  it('submits a valid expense, persists to localStorage, navigates to dashboard, and updates balances', async () => {
    const user = userEvent.setup();
    renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Description'), 'Ferry tickets');
    await user.type(screen.getByLabelText('Amount (₹)'), '1000');
    await user.selectOptions(screen.getByLabelText('Paid By'), 'm4'); // Meera
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel');

    await user.click(screen.getByRole('radio', { name: 'Exact Amounts' }));
    await user.type(screen.getByLabelText('Aarav'), '600');
    await user.type(screen.getByLabelText('Diya'), '400');

    await user.click(screen.getByRole('button', { name: 'Save Expense' }));

    expect(
      screen.getByText('Expense added successfully'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ferry tickets')).toBeInTheDocument();
    expect(screen.getByText('Exact amounts, 2 people')).toBeInTheDocument();

    const persisted = JSON.parse(
      window.localStorage.getItem(EXPENSES_STORAGE_KEY) ?? '[]',
    ) as unknown[];
    expect(persisted).toHaveLength(7);
  });

  it('cancels adding an expense without saving', async () => {
    const user = userEvent.setup();
    const { store } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Description'), 'Unsaved item');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(
      screen.getByRole('heading', { name: 'Trip Splitter' }),
    ).toBeInTheDocument();
    expect(store.getState().expenses.expenses).toHaveLength(6);
  });

  it('supports live previews and submission for equal and percentage splits', async () => {
    const user = userEvent.setup();
    renderApp('/expenses/new');

    // Equal split live preview check
    await user.type(screen.getByLabelText('Description'), 'Snack box');
    await user.type(screen.getByLabelText('Amount (₹)'), '100');
    // Deselect Meera and Rohan -> 3 remaining (Aarav, Diya, Kabir)
    await user.click(screen.getByRole('checkbox', { name: /Meera/i }));
    await user.click(screen.getByRole('checkbox', { name: /Rohan/i }));
    expect(screen.getByText('₹33.34')).toBeInTheDocument();
    expect(screen.getAllByText('₹33.33')).toHaveLength(2);

    // Switch to Exact Amounts and verify dynamic left-to-assign / over messages
    await user.click(screen.getByRole('radio', { name: 'Exact Amounts' }));
    await user.type(screen.getByLabelText('Aarav'), '70');
    expect(screen.getByText('₹30.00 left to assign')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Diya'), '50');
    expect(screen.getByText('₹20.00 over the expense amount')).toBeInTheDocument();

    // Switch to Percentages and submit
    await user.click(screen.getByRole('radio', { name: 'Percentages' }));
    await user.type(screen.getByLabelText('Aarav'), '60');
    await user.type(screen.getByLabelText('Diya'), '40');
    expect(screen.getByText('Total = 100%')).toBeInTheDocument();
    expect(screen.getByText('₹60.00')).toBeInTheDocument();
    expect(screen.getByText('₹40.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save Expense' }));
    expect(screen.getByText('Expense added successfully')).toBeInTheDocument();
    expect(screen.getByText('Snack box')).toBeInTheDocument();
    expect(screen.getByText('Percentages, 2 people')).toBeInTheDocument();
  });

  it('cancels deletion without removing expense, then deletes after confirmation and shows empty state when all deleted', async () => {
    const user = userEvent.setup();
    // Pre-seed storage with a single expense so we can test cancel + deletion + empty state cleanly
    window.localStorage.setItem(
      EXPENSES_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'single-e1',
          description: 'Coffee stop',
          amount: 50000,
          paidBy: 'm1',
          date: '2026-03-14',
          category: 'Food',
          split: {
            type: 'equal',
            memberIds: ['m1', 'm2'],
          },
        },
      ]),
    );

    renderApp('/');

    expect(screen.getByText('Gets back ₹250.00')).toBeInTheDocument();
    expect(screen.getByText('Owes ₹250.00')).toBeInTheDocument();

    // Open and cancel deletion
    await user.click(
      screen.getByRole('button', { name: 'Delete Coffee stop' }),
    );
    const cancelDialog = screen.getByRole('dialog');
    await user.click(within(cancelDialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Coffee stop')).toBeInTheDocument();

    // Open and confirm deletion
    await user.click(
      screen.getByRole('button', { name: 'Delete Coffee stop' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(screen.getByText('No expenses yet')).toBeInTheDocument();
    expect(screen.getAllByText('Settled up')).toHaveLength(5);
    expect(window.localStorage.getItem(EXPENSES_STORAGE_KEY)).toBe('[]');
  });

  it('renders 404 Page Not Found on unknown routes', () => {
    renderApp('/unknown/route');

    expect(
      screen.getByRole('heading', { name: 'Page Not Found' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to Dashboard' }),
    ).toHaveAttribute('href', '/');
  });

  it('supports search, sorting, expense detail modal breakdown, settlement suggestions, and CSV export', async () => {
    const user = userEvent.setup();
    const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      'createObjectURL',
    );
    const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      'revokeObjectURL',
    );
    const createObjectURLMock = vi.fn(() => 'blob:mock-csv');
    const revokeObjectURLMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURLMock,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURLMock,
      configurable: true,
      writable: true,
    });
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    try {
      renderApp('/');

      // Settlement suggestions panel
      expect(
        screen.getByRole('heading', { name: 'Settlement Suggestions' }),
      ).toBeInTheDocument();

      // Sort by Highest amount
      await user.selectOptions(screen.getByLabelText('Sort'), 'highest');
      const sortedRows = screen.getAllByRole('row');
      expect(sortedRows[1]).toHaveTextContent('Villa booking');

      // Search for Groceries and click row to inspect paise-adjusted equal split breakdown
      await user.type(screen.getByLabelText('Search expenses'), 'Groceries');
      expect(screen.getByText(/Showing 1 expense/i)).toBeInTheDocument();

      const groceriesRow = screen.getByRole('row', {
        name: /View details for Groceries/i,
      });
      await user.click(groceriesRow);

      const detailModal = screen.getByRole('dialog');
      expect(
        within(detailModal).getByText('Member Breakdown'),
      ).toBeInTheDocument();
      expect(within(detailModal).getByText('₹333.34')).toBeInTheDocument();
      expect(within(detailModal).getAllByText('₹333.33')).toHaveLength(2);

      await user.click(
        within(detailModal).getByRole('button', { name: 'Close' }),
      );

      // Export CSV for currently filtered expenses
      await user.click(screen.getByRole('button', { name: /Export CSV/i }));
      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Exported 1 expense to CSV')).toBeInTheDocument();
    } finally {
      anchorClickSpy.mockRestore();
      if (originalCreateObjectURL) {
        Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
      }
      if (originalRevokeObjectURL) {
        Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
      }
    }
  });

  it('navigates across Members, Analytics, and responsive navigation controls', async () => {
    const user = userEvent.setup();
    renderApp('/');

    // Toggle mobile menu button aria-expanded state
    const menuToggle = screen.getByRole('button', {
      name: /Open navigation menu/i,
    });
    await user.click(menuToggle);
    expect(
      screen.getByRole('button', { name: /Close navigation menu/i }),
    ).toHaveAttribute('aria-expanded', 'true');

    // Navigate to Members
    await user.click(screen.getByRole('link', { name: 'Members' }));
    expect(
      screen.getByRole('heading', { name: 'Trip Members' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Meera/i }));
    const meeraPanel = screen.getByLabelText('Meera details');
    expect(within(meeraPanel).getByText('₹1,000.00')).toBeInTheDocument();
    expect(within(meeraPanel).getByText('-₹8,112.50')).toBeInTheDocument();

    // Navigate to Analytics
    await user.click(screen.getByRole('link', { name: 'Analytics' }));
    expect(
      screen.getByRole('heading', { name: 'Spending Analytics' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Category spending distribution donut chart',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Member Contributions' }),
    ).toBeInTheDocument();
  });
});
