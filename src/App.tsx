import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AddExpensePage } from './pages/AddExpensePage';
import { AllExpensesPage } from './pages/AllExpensesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { MembersPage } from './pages/MembersPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function AppRoutes() {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="app-workspace">
        <main className="container main-content">
          <Routes>
            <Route path="/" element={<ExpensesPage />} />
            <Route path="/expenses" element={<AllExpensesPage />} />
            <Route path="/expenses/new" element={<AddExpensePage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
