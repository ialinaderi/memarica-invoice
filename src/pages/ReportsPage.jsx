import { useState } from "react";
import Header from "../components/Header";
import { formatNumber, formatToman, toPersianDigits } from "../lib/digits";
import { computeTotals } from "../lib/invoice";
import { todayJalali } from "../lib/jalali";
import { salesByMonth, topCustomers, topProducts } from "../lib/reports";
import { useStore } from "../store";

const sum = (invoices) => invoices.reduce((total, i) => total + computeTotals(i).total, 0);

const Tile = ({ label, value, note }) => (
    <div className="bg-gray-100 rounded-lg p-4 min-w-0">
        <p className="text-xs text-gray-600">{label}</p>
        <p className="font-bold text-gray-800 mt-2 break-words">{value}</p>
        {note && <p className="text-xs text-gray-500 mt-1">{note}</p>}
    </div>
);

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
        <div className="flex h-52 border-b border-gray-300" onPointerLeave={() => setActive(null)}>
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
                                "absolute top-0 z-10 bg-gray-800 text-white rounded px-3 py-2 text-xs whitespace-nowrap pointer-events-none leading-relaxed " +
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
        <h2 className="text-gray-700 font-bold text-sm mb-3">{title}</h2>
        <ol className="flex flex-col gap-3">
            {rows.map(({ name, total }) => (
                <li key={name} className="text-xs text-gray-700">
                    <div className="flex justify-between gap-3 mb-1.5">
                        <span className="min-w-0 break-words">{name || "بدون نام"}</span>
                        <span className="shrink-0">{formatToman(total)}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-l">
                        <div className="h-2 bg-primary rounded-l" style={{ width: `${(total / (rows[0].total || 1)) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ol>
    </section>
);

export default function ReportsPage() {
    const { invoices } = useStore();
    const [paidOnly, setPaidOnly] = useState(false);
    const counted = invoices.filter((i) => (paidOnly ? i.status === "paid" : i.status !== "canceled"));
    const months = salesByMonth(counted, todayJalali());
    const current = months.at(-1);
    const open = invoices.filter((i) => i.status === "pending" || i.status === "approved");

    return (
        <>
            <Header back textHeader="گزارش فروش" />
            <main className="container max-w-xl flex flex-col gap-8 pt-20 pb-10">
                {invoices.length === 0 ? (
                    <p className="pt-12 text-center text-gray-500 text-sm">بعد از ذخیرهٔ اولین فاکتور، گزارش اینجا دیده می‌شود.</p>
                ) : (
                    <>
                        <label className="flex items-center gap-2 text-sm text-gray-700 -mb-4">
                            <input type="checkbox" className="accent-primary w-4 h-4" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} />
                            فقط فاکتورهای پرداخت‌شده
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <Tile label={`${current.name} ${toPersianDigits(current.year)}`} value={formatToman(current.total)} note={`${formatNumber(current.count)} فاکتور`} />
                            <Tile label="کل" value={formatToman(sum(counted))} note={`${formatNumber(counted.length)} فاکتور`} />
                            <Tile label="میانگین هر فاکتور" value={formatToman(counted.length ? Math.round(sum(counted) / counted.length) : 0)} />
                            <Tile label="در انتظار پرداخت" value={formatToman(sum(open))} note={`${formatNumber(open.length)} فاکتور`} />
                        </div>
                        <section>
                            <h2 className="text-gray-700 font-bold text-sm mb-3">شش ماه اخیر</h2>
                            <MonthlyChart months={months} />
                            <div className="flex text-[0.65rem] text-gray-600 pt-2" aria-hidden="true">
                                {months.map((m) => (
                                    <span key={m.index} className="flex-1 text-center">
                                        {m.name}
                                    </span>
                                ))}
                            </div>
                            <details className="mt-4 text-xs text-gray-700">
                                <summary className="cursor-pointer text-primary font-bold">نمایش جدول</summary>
                                <table className="w-full mt-3 text-right">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="py-2">ماه</th>
                                            <th>تعداد</th>
                                            <th>مبلغ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {months.map((m) => (
                                            <tr key={m.index} className="border-b border-gray-100">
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
                            <>
                                <Ranking title="پرفروش‌ترین محصولات" rows={topProducts(counted)} />
                                <Ranking title="مشتری‌های برتر" rows={topCustomers(counted)} />
                            </>
                        )}
                    </>
                )}
            </main>
        </>
    );
}
