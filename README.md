# Trip Splitter

Trip Splitter is a frontend web application for tracking shared group trip expenses. Friends can log who paid, categorize spending, split expenses equally, by exact rupee amounts, or by percentages, and view real-time net balances across all trip members.

## Features

- **Member Balances:** Dynamically computes total paid, share owed, and net balance (`Gets back`, `Owes`, or `Settled up`) for all five members.
- **Three Split Modes:** Supports **Equally** (live share preview), **Exact Amounts** (live remaining/overage status), and **Percentages** (live percentage sum and `₹` previews).
- **Expense Table & Filter:** Newest-first sorting, category filtering (`Food`, `Travel`, `Stay`, `Activities`, `Other`), filtered totals, deletion confirmation dialog, and empty states.
- **Manual Validation:** Hand-written field validation for description, rupee limits, non-future dates, valid payers/categories, and exact/percentage totals.
- **INR Formatting & Persistence:** Indian numbering via `Intl.NumberFormat('en-IN')` and automatic `localStorage` persistence.

## Technology Stack

React 19, TypeScript (`strict: true`), Vite, Redux Toolkit, React Redux (typed hooks), React Router DOM, plain CSS (responsive down to 360px), Vitest, React Testing Library, and ESLint (`typescript-eslint`).

## Installation & Running

```bash
npm install
npm run dev
```

Scripts: `npm run dev` (dev server), `npm run typecheck` (TypeScript check), `npm run lint` (ESLint), `npm run test` (Vitest suite), `npm run build` (typecheck + production bundle).

## Technical Decisions

1. **Integer Paise Arithmetic:** Monetary amounts and exact shares are stored in integer paise (`₹100.00 = 10000`) and parsed via decimal string splitting to prevent IEEE-754 floating-point drift.
2. **Framework-Agnostic Utilities:** Split calculations, balance aggregation, currency formatting, and validation live in `src/utils/` so domain logic stays decoupled from React components and is independently unit-tested.
3. **Manual Form State & Validation:** Forms are built with controlled React state and custom validators rather than external form/schema libraries, keeping validation messages and numeric parsing explicit.

## Money Rounding Strategy

Equal splits divide total paise by selected members using integer division and assign leftover paise (`+1` each) deterministically in member order (e.g., `₹100.00` among 3 members yields `₹33.34`, `₹33.33`, `₹33.33`). Percentage splits convert percentages to integer basis points (`100% = 10000`) and apply deterministic largest-remainder (Hamilton) allocation so total shares always equal the expense amount with zero-sum balance integrity.

## Where and Why `localStorage` Is Used

Expenses load from `localStorage` in `expenseSlice` via `loadExpenses()` (`src/utils/storage.ts`) and persist via a `store.subscribe` listener in `src/app/store.ts`. Handling persistence at the store boundary keeps Redux reducers pure, safely falls back to sample data on corrupted payloads, and preserves an intentional empty `[]` array after deleting all expenses.

## Known Limitations

The member list is fixed to the five trip members in the dataset, and data lives only in local browser storage without backend sync.

## With Another Day

I would add a "Settle Up" debt-simplification modal, inline expense editing, and search across expense descriptions.

## AI Tools Disclosure

AI coding assistance was used to accelerate initial scaffolding, responsive CSS refinement, and test authoring. All financial calculations, rounding logic, validation rules, and Redux/storage behaviors were reviewed and verified with `typecheck`, `lint`, `test`, and `build`.
