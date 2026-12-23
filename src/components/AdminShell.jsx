import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link, NavLink } from "react-router-dom";
import { ADMIN_LINKS, NEW_INVOICE } from "./nav";

const Brand = () => (
    <Link to="/reports" className="flex items-center gap-3 text-white">
        <img src="/logo192.png" alt="" className="w-11 h-11 brightness-0 invert" />
        <span className="font-dana font-extrabold text-xl">معماریکا</span>
    </Link>
);

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Frame of every admin page. It is laid out like the printed invoice: a green
 * block with one round corner over a sage column on the right.
 *
 * `figure` is the page's one important number, shown in the green block.
 */
export default function AdminShell({ title, figure, action, children }) {
    return (
        <div className="min-h-screen bg-white font-iran text-ink lg:pr-60">
            <aside className="hidden lg:flex fixed inset-y-0 right-0 z-20 w-60 flex-col bg-sage">
                <div className="h-44 bg-primary px-6 pt-10">
                    <Brand />
                </div>
                <nav aria-label="بخش‌های پنل" className="flex flex-col gap-1 px-3 pt-6">
                    {ADMIN_LINKS.map(({ to, icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${focus} ` +
                                (isActive
                                    ? "bg-white text-ink font-bold"
                                    : "text-moss hover:bg-white/50")
                            }
                        >
                            <FontAwesomeIcon icon={icon} fixedWidth />
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <Link
                    to={NEW_INVOICE.to}
                    className={`mt-auto m-5 flex items-center justify-center gap-2 rounded-full bg-moss px-4 py-3 text-sm font-bold text-white hover:bg-ink ${focus}`}
                >
                    <FontAwesomeIcon icon={faPlus} />
                    {NEW_INVOICE.label}
                </Link>
            </aside>

            <header className="lg:flex lg:items-start lg:justify-between lg:h-44">
                <div className="bg-primary text-white rounded-bl-[4.5rem] px-5 pt-6 pb-8 lg:h-44 lg:w-3/5 lg:rounded-bl-[6.5rem] lg:px-8 lg:pt-10 lg:pb-0">
                    <h1 className="font-dana font-extrabold text-3xl leading-tight">{title}</h1>
                    {figure && <div className="mt-3">{figure}</div>}
                </div>
                {action && <div className="px-5 pt-5 lg:px-10 lg:pt-10">{action}</div>}
            </header>

            <main className="px-5 pt-6 pb-28 lg:px-8 lg:pt-10 lg:pb-16 max-w-6xl">{children}</main>

            <nav
                aria-label="بخش‌های پنل"
                className="lg:hidden fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 bg-sage pb-[env(safe-area-inset-bottom)]"
            >
                {[...ADMIN_LINKS.slice(0, 2), NEW_INVOICE, ...ADMIN_LINKS.slice(2)].map(({ to, icon, label }) =>
                    to === NEW_INVOICE.to ? (
                        <Link key={to} to={to} aria-label={label} className="flex justify-center items-center">
                            <span className="flex items-center justify-center w-12 h-12 rounded-full bg-moss text-white text-lg">
                                <FontAwesomeIcon icon={faPlus} />
                            </span>
                        </Link>
                    ) : (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                "flex flex-col items-center gap-1 pt-2.5 pb-2 text-[0.7rem] " +
                                (isActive ? "text-ink font-bold bg-white" : "text-moss")
                            }
                        >
                            <FontAwesomeIcon icon={icon} className="text-lg" />
                            {label}
                        </NavLink>
                    )
                )}
            </nav>
        </div>
    );
}

/** The amount shown in the green block, with what it means under it. */
export const Figure = ({ value, children }) => (
    <>
        <p className="font-dana font-extrabold text-2xl leading-none">{value}</p>
        <p className="text-sm mt-2">{children}</p>
    </>
);
