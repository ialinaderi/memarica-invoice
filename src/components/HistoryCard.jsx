import {
    faAngleDown,
    faCopy,
    faDownload,
    faEdit,
    faShareNodes,
    faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import AnimateHeight from "react-animate-height";
import { Link, useNavigate } from "react-router-dom";
import { formatToman, toPersianDigits } from "../lib/digits";
import { computeTotals, customerTitle, STATUSES } from "../lib/invoice";
import { canShare, createPdf, downloadFile, shareFile } from "../lib/pdf";
import { deleteInvoice, duplicateInvoice, setInvoiceStatus, useStore } from "../store";
import { showToast, trySave } from "../toast";
import ProductData from "./ProductData";

const Action = ({ icon, label, ...rest }) => (
    <button
        type="button"
        className="flex items-center gap-1.5 rounded-md border border-primary bg-white text-primary px-3 py-2 text-xs disabled:opacity-50"
        {...rest}
    >
        <FontAwesomeIcon icon={icon} />
        {label}
    </button>
);

export default function HistoryCard({ invoice }) {
    const { settings } = useStore();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [building, setBuilding] = useState(false);
    // Kept with the invoice it was made from, so an outdated one is not shared.
    const [built, setBuilt] = useState(null);
    const file = built?.invoice === invoice ? built.file : null;
    const totals = computeTotals(invoice);

    async function download() {
        setBuilding(true);
        try {
            const pdf = file ?? (await createPdf(invoice, settings));
            setBuilt({ invoice, file: pdf });
            downloadFile(pdf);
        } catch (error) {
            console.error(error);
            showToast("ساخت PDF انجام نشد. دوباره تلاش کنید.", { error: true });
        } finally {
            setBuilding(false);
        }
    }

    function remove() {
        const undo = trySave(() => deleteInvoice(invoice.id));
        if (undo)
            showToast(`فاکتور ${toPersianDigits(invoice.number)} حذف شد`, {
                action: { label: "بازگردانی", run: () => trySave(undo) },
            });
    }

    function duplicate() {
        const copy = trySave(() => duplicateInvoice(invoice.id));
        if (!copy) return;
        showToast(`کپی با شماره ${toPersianDigits(copy.number)} ساخته شد`);
        navigate(`/invoices/${copy.id}`);
    }

    return (
        <article
            data-testid="history-card"
            className={
                "bg-gray-100 transition-all duration-400 p-5 rounded-lg w-full border border-primary " +
                (invoice.status === "canceled" ? "opacity-60" : "")
            }
        >
            <div className="flex justify-between text-sm items-center mb-5 text-gray-500">
                <p>
                    تاریخ: <span dir="ltr">{toPersianDigits(invoice.date)}</span>
                </p>
                <p>
                    شماره: <span dir="ltr">{toPersianDigits(invoice.number)}</span>
                </p>
                <Link to={`/invoices/${invoice.id}`} aria-label="ویرایش" title="ویرایش">
                    <FontAwesomeIcon className="text-gray-500 text-xl" icon={faEdit} />
                </Link>
            </div>
            <div className="flex justify-between items-end gap-3">
                <div className="min-w-0">
                    <p className="text-gray-700 text-xs font-bold mb-2">نام و نام خانوادگی مشتری</p>
                    <p className="text-gray-700 break-words">{customerTitle(invoice) || "——"}</p>
                </div>
                <select
                    aria-label="وضعیت"
                    value={invoice.status}
                    onChange={(e) => trySave(() => setInvoiceStatus(invoice.id, e.target.value))}
                    className="bg-white border border-gray-300 rounded text-xs text-gray-700 px-2 py-2 shrink-0"
                >
                    {Object.entries(STATUSES).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </div>
            <div className="flex flex-wrap gap-2 mt-5">
                <Action icon={faDownload} label={building ? "درحال ساخت..." : "PDF"} disabled={building} onClick={download} />
                {file && canShare(file) && (
                    <Action
                        icon={faShareNodes}
                        label="اشتراک‌گذاری"
                        onClick={() =>
                            shareFile(file).catch(() => showToast("اشتراک‌گذاری انجام نشد.", { error: true }))
                        }
                    />
                )}
                <Action icon={faCopy} label="کپی" onClick={duplicate} />
                <Action icon={faTrash} label="حذف" onClick={remove} />
            </div>
            <AnimateHeight id={`details-${invoice.id}`} height={open ? "auto" : 0}>
                {(invoice.phone || invoice.address || invoice.notes) && (
                    <div className="text-sm text-gray-700 mt-5 flex flex-col gap-2">
                        {invoice.phone && (
                            <p>
                                تلفن:{" "}
                                <a dir="ltr" className="text-primary" href={`tel:${invoice.phone}`}>
                                    {toPersianDigits(invoice.phone)}
                                </a>
                            </p>
                        )}
                        {invoice.address && <p>آدرس: {invoice.address}</p>}
                        {invoice.notes && <p className="whitespace-pre-line">توضیحات: {invoice.notes}</p>}
                    </div>
                )}
                <p className="block tracking-wide text-gray-700 text-xs font-bold mb-2 mt-5">اطلاعات محصولات</p>
                <div className="flex flex-col gap-3">
                    {invoice.items.map((item) => (
                        <ProductData key={item.id} item={item} />
                    ))}
                </div>
                <div className="text-xs text-gray-700 mt-4 flex flex-col gap-1">
                    {totals.discount > 0 && <p>تخفیف: {formatToman(totals.discount)}</p>}
                    {totals.tax > 0 && <p>مالیات: {formatToman(totals.tax)}</p>}
                    {totals.shipping > 0 && <p>هزینه حمل: {formatToman(totals.shipping)}</p>}
                </div>
            </AnimateHeight>
            <button
                type="button"
                aria-expanded={open}
                aria-controls={`details-${invoice.id}`}
                onClick={() => setOpen(!open)}
                className="flex justify-between items-center bg-primary text-white text-xs mt-5 -mx-5 -mb-5 py-2 px-5 rounded-br-md rounded-bl-md font-bold w-[calc(100%+2.5rem)]"
            >
                <span className="flex-1 text-right">مجموع</span>
                <FontAwesomeIcon
                    className={"text-xl transition-transform duration-300 " + (open ? "rotate-180" : "rotate-0")}
                    icon={faAngleDown}
                />
                <span className="flex-1 text-left">{formatToman(totals.total)}</span>
            </button>
        </article>
    );
}
