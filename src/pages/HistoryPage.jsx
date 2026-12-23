import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Empty, quietButton, SearchBox, solidButton } from "../components/admin";
import AdminShell, { Figure } from "../components/AdminShell";
import InvoiceRow from "../components/InvoiceRow";
import InvoiceSheet from "../components/InvoiceSheet";
import { formatNumber, formatToman } from "../lib/digits";
import { STATUSES } from "../lib/invoice";
import { groupByMonth, totalOf } from "../lib/reports";
import { matches } from "../lib/search";
import { useStore } from "../store";

const PAGE_SIZE = 30;

export default function HistoryPage() {
    const { invoices } = useStore();
    const [params, setParams] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [limit, setLimit] = useState(PAGE_SIZE);
    const query = params.get("q") ?? "";
    const status = params.get("status") ?? "";
    const opened = invoices.find((i) => i.id === params.get("invoice"));

    const withParam = (name, value) => {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
    };
    function setFilter(name, value) {
        setParams(withParam(name, value), { replace: true });
        setLimit(PAGE_SIZE);
    }

    const searched = useMemo(
        () =>
            invoices.filter((i) =>
                matches(query, [
                    i.number,
                    i.name,
                    i.phone,
                    i.date,
                    ...i.items.flatMap((item) => [item.productName, item.brand]),
                ])
            ),
        [invoices, query]
    );
    const found = status ? searched.filter((i) => i.status === status) : searched;
    const groups = groupByMonth(found, limit);
    const count = (value) => searched.filter((i) => !value || i.status === value).length;

    return (
        <AdminShell
            title="فاکتورها"
            figure={
                <Figure value={formatToman(totalOf(found))}>
                    {formatNumber(found.length)} فاکتور، بدون احتساب لغوشده‌ها
                </Figure>
            }
        >
            {invoices.length === 0 ? (
                <Empty title="هنوز فاکتوری ندارید">
                    <Link className={solidButton + " mt-4"} to="/">
                        ساخت اولین فاکتور
                    </Link>
                </Empty>
            ) : (
                <>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="lg:w-80">
                            <SearchBox value={query} onChange={(q) => setFilter("q", q)} placeholder="نام مشتری، شماره یا محصول" />
                        </div>
                        <div className="flex gap-1 overflow-x-auto -mx-5 px-5 lg:m-0 lg:p-0" role="group" aria-label="وضعیت">
                            {[["", "همه"], ...Object.entries(STATUSES)].map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={status === value}
                                    onClick={() => setFilter("status", value)}
                                    className={
                                        "shrink-0 rounded-full px-4 py-2.5 text-sm " +
                                        (status === value ? "bg-moss text-white font-bold" : "text-moss hover:bg-mist")
                                    }
                                >
                                    {label} {formatNumber(count(value))}
                                </button>
                            ))}
                        </div>
                    </div>

                    {found.length === 0 && (
                        <Empty title="فاکتوری با این مشخصات پیدا نشد">
                            <button type="button" className={quietButton + " mt-4"} onClick={() => setParams({}, { replace: true })}>
                                پاک کردن جستجو و فیلتر
                            </button>
                        </Empty>
                    )}
                    {groups.map((group) => (
                        <section key={group.key} className="mt-8">
                            <h2 className="flex justify-between items-baseline gap-4 pb-2 border-b-2 border-primary lg:px-3">
                                <span className="font-dana font-extrabold text-lg">{group.label}</span>
                                <span className="text-sm text-moss">{formatToman(group.total)}</span>
                            </h2>
                            {group.invoices.map((invoice) => (
                                <InvoiceRow key={invoice.id} invoice={invoice} to={`?${withParam("invoice", invoice.id)}`} />
                            ))}
                        </section>
                    ))}
                    {found.length > limit && (
                        <button type="button" className={quietButton + " w-full mt-8"} onClick={() => setLimit(limit + PAGE_SIZE)}>
                            نمایش بیشتر
                        </button>
                    )}
                </>
            )}
            {opened && (
                <InvoiceSheet
                    key={opened.id}
                    invoice={opened}
                    onClose={() =>
                        location.state?.fromList
                            ? navigate(-1)
                            : setParams(withParam("invoice", ""), { replace: true })
                    }
                />
            )}
        </AdminShell>
    );
}
