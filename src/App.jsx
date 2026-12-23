import { Link, Route, Routes } from "react-router-dom";
import { Empty, solidButton } from "./components/admin";
import AdminShell from "./components/AdminShell";
import Toasts from "./components/Toasts";
import CustomersPage from "./pages/CustomersPage";
import HistoryPage from "./pages/HistoryPage";
import InvoicePage from "./pages/InvoicePage";
import ProductsPage from "./pages/ProductsPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";

const NotFound = () => (
    <AdminShell title="صفحه پیدا نشد">
        <Empty title="این صفحه وجود ندارد">
            <Link className={solidButton + " mt-4"} to="/">
                صدور پیش‌فاکتور
            </Link>
        </Empty>
    </AdminShell>
);

export default function App() {
    return (
        <>
            <Routes>
                <Route path="/" element={<InvoicePage />} />
                <Route path="/invoices/:id" element={<InvoicePage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
            <Toasts />
        </>
    );
}
