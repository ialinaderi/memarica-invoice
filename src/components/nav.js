import {
    faBoxOpen,
    faChartColumn,
    faFileInvoice,
    faGear,
    faHistory,
    faUsers,
} from "@fortawesome/free-solid-svg-icons";

export const NEW_INVOICE = { to: "/", icon: faFileInvoice, label: "صدور پیش‌فاکتور" };

export const ADMIN_LINKS = [
    { to: "/reports", icon: faChartColumn, label: "داشبورد" },
    { to: "/history", icon: faHistory, label: "فاکتورها" },
    { to: "/customers", icon: faUsers, label: "مشتری‌ها" },
    { to: "/products", icon: faBoxOpen, label: "محصولات" },
    { to: "/settings", icon: faGear, label: "تنظیمات" },
];
