import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import HistoryCard from "../components/HistoryCard";
import Input from "../components/Input";
import { formatNumber, formatToman } from "../lib/digits";
import { computeTotals, STATUSES } from "../lib/invoice";
import { matches } from "../lib/search";
import { useStore } from "../store";

const PAGE_SIZE = 20;

export default function HistoryPage() {
    const { invoices } = useStore();
    const [params, setParams] = useSearchParams();
    const [limit, setLimit] = useState(PAGE_SIZE);
    const query = params.get("q") ?? "";
    const status = params.get("status") ?? "";

    function setFilter(name, value) {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value);
        else next.delete(name);
        setParams(next, { replace: true });
        setLimit(PAGE_SIZE);
    }

    const found = useMemo(
        () =>
            invoices
                .filter(
                    (i) =>
                        (!status || i.status === status) &&
                        matches(query, [
                            i.number,
                            i.name,
                            i.phone,
                            i.date,
                            ...i.items.flatMap((item) => [item.productName, item.brand]),
                        ])
                )
                .sort((a, b) => b.createdAt - a.createdAt),
        [invoices, query, status]
    );
    const total = found
        .filter((i) => i.status !== "canceled")
        .reduce((sum, i) => sum + computeTotals(i).total, 0);

    return (
        <>
            <Header back textHeader="تاریخچه فاکتورها" />
            <main className="container max-w-xl flex flex-col gap-5 pt-20 pb-10">
                {invoices.length === 0 ? (
                    <p className="pt-12 text-center text-gray-500 text-sm">
                        هنوز فاکتوری ذخیره نشده است.{" "}
                        <Link className="text-primary font-bold" to="/">
                            اولین فاکتور را بسازید
                        </Link>
                    </p>
                ) : (
                    <>
                        <Input
                            id="search"
                            type="search"
                            label="جستجو"
                            placeholder="نام مشتری، شماره، محصول..."
                            value={query}
                            onChange={(e) => setFilter("q", e.target.value)}
                        />
                        <div className="flex flex-wrap gap-2">
                            {[["", "همه"], ...Object.entries(STATUSES)].map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={status === value}
                                    onClick={() => setFilter("status", value)}
                                    className={
                                        "rounded-full border border-primary px-3 py-1.5 text-xs " +
                                        (status === value ? "bg-primary text-white" : "bg-white text-primary")
                                    }
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <p className="flex justify-between text-xs text-gray-500">
                            <span>{formatNumber(found.length)} فاکتور</span>
                            <span>جمع بدون لغوشده‌ها: {formatToman(total)}</span>
                        </p>
                        {found.length === 0 && (
                            <p className="py-8 text-center text-gray-500 text-sm">
                                فاکتوری با این مشخصات پیدا نشد.
                            </p>
                        )}
                        {found.slice(0, limit).map((invoice) => (
                            <HistoryCard key={invoice.id} invoice={invoice} />
                        ))}
                        {found.length > limit && (
                            <button
                                type="button"
                                className="rounded-md border border-primary text-primary px-4 py-2.5 text-sm"
                                onClick={() => setLimit(limit + PAGE_SIZE)}
                            >
                                نمایش بیشتر
                            </button>
                        )}
                    </>
                )}
            </main>
        </>
    );
}
