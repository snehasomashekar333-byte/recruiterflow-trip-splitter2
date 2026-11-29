import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="card not-found-card">
      <span className="not-found-code">404</span>
      <h1 className="page-title">Page Not Found</h1>
      <p className="page-subtitle">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Dashboard
      </Link>
    </div>
  );
}
