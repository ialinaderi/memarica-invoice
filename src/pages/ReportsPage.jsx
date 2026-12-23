import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, solidButton, StatusIcon, statusLook } from "../components/admin";
import AdminShell, { Figure } from "../components/AdminShell";
import InvoiceRow from "../components/InvoiceRow";
import { formatNumber, formatToman, toPersianDigits } from "../lib/digits";
import { STATUSES } from "../lib/invoice";
import { todayJalali } from "../lib/jalali";
import { groupByMonth, salesByMonth, topCustomers, topProducts, totalOf } from "../lib/reports";
import { useStore } from "../store";

const sectionTitle = "font-dana font-extrabold text-lg";

/** 12500000 -> "۱۲٫۵ میلیون", short enough for a chart label. */
function compact(value) {
    const [size, unit] =
        value >= 1e9 ? [1e9, " میلیارد"] : value >= 1e6 ? [1e6, " میلیون"] : value >= 1e3 ? [1e3, " هزار"] : [1, ""];
    return (value / size).toLocaleString("fa-IR", { maximumFractionDigits: 1 }) + unit;
}

function MonthlyChart({ months }) {
    const [active, setActive] = useState(null);
    const max = Math.max(...months.map((m) => m.total), 1);
    const highest = months.findIndex((m) => m.total === max);
    return (
        <div className="flex h-56 lg:h-72 border-b-2 border-primary" onPointerLeave={() => setActive(null)}>
            {months.map((m, i) => (
                <button
                    key={m.index}
                    type="button"
                    aria-label={`${m.name} ${toPersianDigits(m.year)}: ${formatToman(m.total)}، ${formatNumber(m.count)} فاکتور`}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="relative flex-1 min-w-0 flex flex-col justify-end items-center pt-8 cursor-default focus:outline-none"
                >
                    {active === i ? (
                        <span
                            className={
                                "absolute top-0 z-10 bg-ink text-white rounded px-3 py-2 text-xs whitespace-nowrap pointer-events-none leading-relaxed " +
                                (i < months.length / 2 ? "right-0" : "left-0")
                            }
                        >
                            {m.name} {toPersianDigits(m.year)}
                            <br />
                            <strong>{formatToman(m.total)}</strong>
                            <br />
                            {formatNumber(m.count)} فاکتور
                        </span>
                    ) : null}
                    <span
                        data-testid="bar"
                        className={
                            "relative shrink-0 w-6 max-w-[70%] rounded-t bg-primary " +
                            (active !== null && active !== i ? "opacity-50" : "")
                        }
                        style={{ height: `${(m.total / max) * 100}%` }}
                    >
                        {/* Outside the flow, so it cannot squeeze the bar. */}
                        {i === highest && active === null && (
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 text-[0.65rem] text-gray-700 whitespace-nowrap">
                                {compact(m.total)}
                            </span>
                        )}
                    </span>
                </button>
            ))}
        </div>
    );
}

const Ranking = ({ title, rows }) => (
    <section>
        <h2 className={sectionTitle + " mb-4"}>{title}</h2>
        <ol className="flex flex-col gap-4">
            {rows.map(({ name, total }) => (
                <li key={name} className="text-sm">
                    <div className="flex justify-between gap-3 mb-2">
                        <span className="min-w-0 break-words">{name || "بدون نام"}</span>
                        <span className="shrink-0 text-moss">{formatToman(total)}</span>
                    </div>
                    <div className="h-2 bg-sage rounded-l-full">
                        <div className="h-2 bg-primary rounded-l-full" style={{ width: `${(total / (rows[0].total || 1)) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ol>
    </section>
);

/** Where the money of the open and paid invoices stands; each leads to its list. */
const StatusSummary = ({ invoices }) => (
    <ul className="grid lg:grid-cols-3 lg:gap-4">
        {["pending", "approved", "paid"].map((status) => {
            const own = invoices.filter((i) => i.status === status);
            return (
                <li key={status} className="border-b border-sage lg:border-0">
                    <Link
                        to={`/history?status=${status}`}
                        className="flex lg:flex-col items-center lg:items-start gap-3 lg:gap-4 py-3.5 lg:p-5 lg:rounded-xl lg:bg-mist hover:bg-sage"
                    >
                        <span className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${statusLook(status)}`}>
                            <StatusIcon status={status} />
                        </span>
                        <span className="flex-1 flex justify-between items-center gap-3 lg:block w-full">
                            <span className="text-sm">
                                {STATUSES[status]}
                                <span className="block lg:inline text-moss text-xs mt-1 lg:mt-0 lg:mr-2 whitespace-nowrap">{formatNumber(own.length)} فاکتور</span>
                            </span>
                            <span className="font-dana font-extrabold whitespace-nowrap lg:block lg:text-xl lg:mt-2">{formatToman(totalOf(own))}</span>
                        </span>
                    </Link>
                </li>
            );
        })}
    </ul>
);

export default function ReportsPage() {
    const { invoices } = useStore();
    const [paidOnly, setPaidOnly] = useState(false);
    const active = invoices.filter((i) => i.status !== "canceled");
    const counted = paidOnly ? active.filter((i) => i.status === "paid") : active;
    const months = salesByMonth(counted, todayJalali());
    const [previous, current] = salesByMonth(active, todayJalali(), 2);
    const recent = groupByMonth(invoices, 5).flatMap((group) => group.invoices);

    return (
        <AdminShell
            title="داشبورد"
            figure={
                <Figure value={formatToman(current.total)}>
                    {formatNumber(current.count)} فاکتور در {current.name}؛ {previous.name}: {formatToman(previous.total)}
                </Figure>
            }
        >
            {invoices.length === 0 ? (
                <Empty title="هنوز چیزی برای نمایش نیست">
                    بعد از ذخیرهٔ اولین فاکتور، فروش شما اینجا دیده می‌شود.
                    <br />
                    <Link className={solidButton + " mt-4"} to="/">
                        ساخت اولین فاکتور
                    </Link>
                </Empty>
            ) : (
                <div className="flex flex-col gap-12">
                    <StatusSummary invoices={invoices} />

                    <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
                        <section className="min-w-0">
                            <div className="flex justify-between items-center gap-3 mb-2">
                                <h2 className={sectionTitle + " whitespace-nowrap"}>فروش شش ماه اخیر</h2>
                                <label className="flex items-center gap-2 py-2 text-xs min-[360px]:text-sm text-moss whitespace-nowrap">
                                    <input type="checkbox" className="accent-primary w-4 h-4" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} />
                                    فقط پرداخت‌شده
                                </label>
                            </div>
                            <MonthlyChart months={months} />
                            <div className="flex text-xs text-moss pt-2" aria-hidden="true">
                                {months.map((m) => (
                                    <span key={m.index} className="flex-1 text-center">
                                        {m.name}
                                    </span>
                                ))}
                            </div>
                            <details className="mt-5 text-sm">
                                <summary className="cursor-pointer text-moss font-bold">نمایش جدول</summary>
                                <table className="w-full mt-3 text-right">
                                    <thead>
                                        <tr className="border-b border-sage">
                                            <th className="py-2">ماه</th>
                                            <th>تعداد</th>
                                            <th>مبلغ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {months.map((m) => (
                                            <tr key={m.index} className="border-b border-sage">
                                                <td className="py-2">
                                                    {m.name} {toPersianDigits(m.year)}
                                                </td>
                                                <td>{formatNumber(m.count)}</td>
                                                <td>{formatToman(m.total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </details>
                        </section>
                        {counted.length > 0 && (
                            <div className="flex flex-col gap-10 min-w-0">
                                <Ranking title="پرفروش‌ترین محصولات" rows={topProducts(counted, 4)} />
                                <Ranking title="مشتری‌های برتر" rows={topCustomers(counted, 4)} />
                            </div>
                        )}
                    </div>

                    <section>
                        <div className="flex justify-between items-baseline pb-2 border-b-2 border-primary lg:px-3">
                            <h2 className={sectionTitle}>آخرین فاکتورها</h2>
                            <Link to="/history" className="relative after:absolute after:-inset-3 text-sm text-moss font-bold underline underline-offset-4">
                                همه فاکتورها
                            </Link>
                        </div>
                        {recent.map((invoice) => (
                            <InvoiceRow key={invoice.id} invoice={invoice} to={`/history?invoice=${invoice.id}`} />
                        ))}
                    </section>
                </div>
            )}
        </AdminShell>
    );
}
