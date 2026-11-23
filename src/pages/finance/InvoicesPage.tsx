import { Navigate } from 'react-router-dom';

/** Route legacy finance links through the single protected Google Sheets invoice workflow. */
export default function InvoicesPage() {
  return <Navigate to="/sales/contracts?tab=invoices" replace />;
}
