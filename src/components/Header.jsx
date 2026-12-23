import {
    faArrowLeft,
    faBars,
    faBoxOpen,
    faChartColumn,
    faFileInvoice,
    faGear,
    faHistory,
    faUsers,
    faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

const LINKS = [
    { to: "/", icon: faFileInvoice, label: "صدور پیش‌فاکتور" },
    { to: "/history", icon: faHistory, label: "تاریخچه فاکتورها" },
    { to: "/customers", icon: faUsers, label: "مشتری‌ها" },
    { to: "/products", icon: faBoxOpen, label: "محصولات" },
    { to: "/reports", icon: faChartColumn, label: "گزارش فروش" },
    { to: "/settings", icon: faGear, label: "تنظیمات و پشتیبان" },
];

function Menu({ side, onClose }) {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-30 bg-black/30" onClick={onClose}>
            <nav
                aria-label="منوی اصلی"
                className={`absolute inset-y-0 ${side} w-64 bg-white shadow-xl flex flex-col`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="h-14 px-4 flex items-center justify-between border-b bg-gray-50">
                    <span className="text-primary font-bold">معماریکا</span>
                    <button type="button" aria-label="بستن منو" autoFocus onClick={onClose} className="p-2 -m-2">
                        <FontAwesomeIcon className="text-primary text-xl flex" icon={faXmark} />
                    </button>
                </div>
                {LINKS.map(({ to, icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end
                        onClick={onClose}
                        className={({ isActive }) =>
                            "flex items-center gap-3 px-5 py-4 text-sm border-b border-gray-100 " +
                            (isActive ? "text-primary font-bold bg-gray-50" : "text-gray-700")
                        }
                    >
                        <FontAwesomeIcon icon={icon} fixedWidth />
                        {label}
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}

export default function Header({ back = false, textHeader }) {
    const [menuOpen, setMenuOpen] = useState(false);
    return (
        <>
            <header className="border-b h-14 flex w-full px-4 py-2 gap-4 shadow items-center bg-gray-50 fixed top-0 z-20">
                {!back ? (
                    <Link to="/history" aria-label="تاریخچه فاکتورها" className="p-2 -m-2">
                        <FontAwesomeIcon className="text-primary text-xl flex" icon={faHistory} />
                    </Link>
                ) : (
                    <button
                        type="button"
                        aria-label="منو"
                        className="p-2 -m-2"
                        onClick={() => setMenuOpen(true)}
                    >
                        <FontAwesomeIcon className="text-primary text-xl flex" icon={faBars} />
                    </button>
                )}
                <h1 className="flex items-center text-primary font-bold w-full text-center justify-center">
                    {textHeader ? textHeader : "صدور پیش‌فاکتور معماریکا"}
                </h1>
                {!back ? (
                    <button
                        type="button"
                        aria-label="منو"
                        className="p-2 -m-2"
                        onClick={() => setMenuOpen(true)}
                    >
                        <FontAwesomeIcon className="text-primary text-xl flex" icon={faBars} />
                    </button>
                ) : (
                    <Link to="/" aria-label="بازگشت به صدور پیش‌فاکتور" className="p-2 -m-2">
                        <FontAwesomeIcon className="text-primary text-xl flex" icon={faArrowLeft} />
                    </Link>
                )}
            </header>
            {menuOpen && <Menu side={back ? "right-0" : "left-0"} onClose={() => setMenuOpen(false)} />}
        </>
    );
}
