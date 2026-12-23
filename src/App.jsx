import { Link, Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import Toasts from "./components/Toasts";
import CustomersPage from "./pages/CustomersPage";
import HistoryPage from "./pages/HistoryPage";
import InvoicePage from "./pages/InvoicePage";
import ProductsPage from "./pages/ProductsPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";

const NotFound = () => (
    <>
        <Header back textHeader="صفحه پیدا نشد" />
        <p className="pt-32 text-center text-gray-500 text-sm">
            این صفحه وجود ندارد.{" "}
            <Link className="text-primary font-bold" to="/">
                صدور پیش‌فاکتور
            </Link>
        </p>
    </>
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
