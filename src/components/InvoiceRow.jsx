import { Link } from "react-router-dom";
import { formatToman, toPersianDigits } from "../lib/digits";
import { computeTotals, customerTitle } from "../lib/invoice";
import { StatusBadge } from "./admin";

/** One line of an invoice list; `to` opens its details. */
export default function InvoiceRow({ invoice, to }) {
    const canceled = invoice.status === "canceled";
    return (
        <Link
            to={to}
            // Lets closing the details go back instead of adding a history entry.
            state={{ fromList: true }}
            data-testid="invoice-row"
            className="grid grid-cols-[1fr_auto] lg:grid-cols-[6rem_1fr_6rem_8rem_11rem] items-center gap-x-4 gap-y-2 border-b border-sage py-4 lg:px-3 hover:bg-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
            <span className="min-w-0 lg:order-2">
                <span className="block font-bold break-words">{customerTitle(invoice) || "بدون نام"}</span>
                <span className="block text-xs text-moss mt-1 truncate">
                    {invoice.items.map((i) => i.productName).join("، ")}
                </span>
            </span>
            <span
                className={
                    "font-dana font-extrabold text-left lg:order-5 whitespace-nowrap " +
                    (canceled ? "line-through text-gray-500" : "")
                }
            >
                {formatToman(computeTotals(invoice).total)}
            </span>
            <span className="text-xs text-moss lg:contents">
                <bdi dir="ltr" className="lg:order-1 lg:text-sm">{toPersianDigits(invoice.number)}</bdi>
                <span className="lg:hidden">، </span>
                <bdi dir="ltr" className="lg:order-3 lg:text-sm">{toPersianDigits(invoice.date)}</bdi>
            </span>
            <span className="text-left lg:text-right lg:order-4">
                <StatusBadge status={invoice.status} />
            </span>
        </Link>
    );
}
