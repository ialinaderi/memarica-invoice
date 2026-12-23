import { faAngleDown, faEye, faShareNodes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import AnimateHeight from "react-animate-height";
import { formatToman, numberToWords, toEnglishDigits, toPersianDigits } from "../lib/digits";
import {
    blankInvoice,
    computeTotals,
    GENDERS,
    newItem,
    nextInvoiceNumber,
    STATUSES,
    validateInvoice,
} from "../lib/invoice";
import { todayJalali } from "../lib/jalali";
import { canPreview, canShare, createPdf, downloadFile, shareFile, warmUp } from "../lib/pdf";
import { clearDraft, getState, readDraft, saveInvoice, useStore, writeDraft } from "../store";
import { showToast, trySave } from "../toast";
import Input, { DecimalInput, MoneyInput, Select, TextArea } from "./Input";
import DatePicker from "./DatePicker";
import ProductCard from "./ProductCard";

const hasMoreInfo = (f) =>
    Boolean(
        f.phone || f.address || f.discount || f.taxPercent || f.shipping || f.notes || f.status !== "pending"
    );

const SummaryLine = ({ label, value }) => (
    <div className="flex justify-between">
        <span>{label}</span>
        <span>{value}</span>
    </div>
);

/** Creates a new invoice, or edits the given one. */
export default function InvoiceForm({ invoice, onNew }) {
    const { invoices, customers, products, settings } = useStore();
    const draftKey = invoice?.id ?? "new";

    const [initial] = useState(() => {
        const base = invoice ?? blankInvoice(getState().invoices, getState().settings);
        const draft = readDraft(draftKey);
        return { base, draft, form: draft ? { ...base, ...draft } : base };
    });
    const [form, setForm] = useState(initial.form);
    const [dirty, setDirty] = useState(Boolean(initial.draft));
    const [restored, setRestored] = useState(Boolean(initial.draft));
    const [showErrors, setShowErrors] = useState(false);
    const [showMore, setShowMore] = useState(() => hasMoreInfo(initial.form));
    const [file, setFile] = useState(null);
    const [building, setBuilding] = useState(false);
    const [pickingDate, setPickingDate] = useState(false);
    const formRef = useRef(null);
    // Identifies the latest edit, so a PDF of older data is never offered.
    const revision = useRef(0);

    const today = todayJalali();
    const touch = Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const totals = computeTotals(form);
    const errors = showErrors ? validateInvoice(form, invoices) : {};
    const saved = invoices.find((i) => i.id === form.id);

    useEffect(() => {
        if (dirty) writeDraft(draftKey, form);
    }, [dirty, draftKey, form]);

    useEffect(warmUp, []);

    function update(changes) {
        revision.current++;
        setForm((f) => ({ ...f, ...(typeof changes === "function" ? changes(f) : changes) }));
        setDirty(true);
        setFile(null);
    }
    const field = (name) => (e) => update({ [name]: e.target.value });

    const updateItem = (id, changes) =>
        update((f) => ({ items: f.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) }));

    function addItem() {
        // Rendered at once: phones only open the keyboard during the tap itself.
        flushSync(() => update((f) => ({ items: [...f.items, newItem()] })));
        const cards = formRef.current.querySelectorAll("[data-testid=product-card]");
        const card = cards[cards.length - 1];
        card.querySelector("input").focus({ preventScroll: true });
        card.scrollIntoView?.({ block: "center", behavior: "smooth" });
    }

    /** The keyboard's "next" key walks through the fields instead of submitting. */
    function goToNextField(e) {
        if (e.key !== "Enter" || e.target.tagName !== "INPUT" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        const fields = [...formRef.current.querySelectorAll("input, select, textarea")].filter(
            (field) => field.offsetParent !== null
        );
        const next = fields[fields.indexOf(e.target) + 1];
        if (next) next.focus();
        else e.target.blur();
    }

    const removeItem = (id) =>
        update((f) => ({ items: f.items.filter((i) => i.id !== id) }));

    const moveItem = (index, step) =>
        update((f) => {
            const items = [...f.items];
            [items[index], items[index + step]] = [items[index + step], items[index]];
            return { items };
        });

    function changeName(name) {
        const known = customers.find((c) => c.name === name);
        if (known && !form.phone && !form.address) {
            const { gender, phone, address } = known;
            update({ name, gender, phone, address });
            if (phone || address) setShowMore(true);
        } else update({ name });
    }

    function save() {
        const problems = validateInvoice(form, getState().invoices);
        if (Object.keys(problems).length) {
            setShowErrors(true);
            if (problems.discount || problems.taxPercent) setShowMore(true);
            showToast(problems.items ?? "لطفاً موارد مشخص‌شده را کامل کنید", { error: true });
            // Wait for the messages to be on screen.
            setTimeout(() => {
                const first = formRef.current?.querySelector("[aria-invalid]");
                first?.focus({ preventScroll: true });
                first?.scrollIntoView({ block: "center", behavior: "smooth" });
            }, 50);
            return null;
        }
        const result = trySave(() => saveInvoice(form));
        if (!result) return null;
        clearDraft(draftKey);
        setForm(result);
        setDirty(false);
        setRestored(false);
        setShowErrors(false);
        return result;
    }

    async function buildPdf() {
        const result = save();
        if (!result) return;
        const current = revision.current;
        setBuilding(true);
        try {
            const pdf = await createPdf(result, settings);
            if (current === revision.current) setFile(pdf);
        } catch (error) {
            console.error(error);
            showToast("ساخت PDF انجام نشد. فاکتور ذخیره شده است؛ دوباره تلاش کنید.", { error: true });
        } finally {
            setBuilding(false);
        }
    }

    function discardDraft() {
        const old = form;
        clearDraft(draftKey);
        if (invoice) {
            revision.current++;
            setForm(initial.base);
            setDirty(false);
            setRestored(false);
            setFile(null);
        } else onNew();
        showToast("تغییرات ذخیره‌نشده کنار گذاشته شد", {
            action: {
                label: "بازگردانی",
                run: () => {
                    writeDraft(draftKey, old);
                    if (!invoice) return onNew();
                    revision.current++;
                    setForm(old);
                    setDirty(true);
                    setRestored(true);
                    setFile(null);
                },
            },
        });
    }

    const mainButton = "rounded-md inline-block w-fit bg-primary px-5 py-2.5 text-sm font-semibold text-white ";
    const iconButton = "w-11 h-11 text-primary text-lg leading-none";

    return (
        <div className="container max-w-xl mt-16">
            <form
                ref={formRef}
                className="py-6"
                noValidate
                onKeyDown={goToNextField}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!building && !file) buildPdf();
                }}
            >
                <div className="flex gap-4 mb-6">
                    <div className="flex-1 min-w-0">
                        <Input
                            value={form.number}
                            autoComplete="off"
                            id="invoice_number"
                            label="شماره صورتحساب"
                            placeholder="1-2-3"
                            ltr
                            onChange={(e) => update({ number: toEnglishDigits(e.target.value) })}
                            error={errors.number}
                        />
                        {errors.number && (
                            <button
                                type="button"
                                className="text-primary text-xs font-bold mt-2"
                                onClick={() =>
                                    update({
                                        number: nextInvoiceNumber(invoices, form.date, settings.firstNumber),
                                    })
                                }
                            >
                                استفاده از شماره بعدی
                            </button>
                        )}
                    </div>
                    <Input
                        value={form.date}
                        autoComplete="off"
                        // Number pads have no slash, so on touch screens a calendar opens.
                        readOnly={touch}
                        onClick={touch ? () => setPickingDate(true) : undefined}
                        id="date"
                        className="flex-1 min-w-0"
                        label="تاریخ"
                        placeholder={today}
                        ltr
                        onChange={(e) => update({ date: toEnglishDigits(e.target.value) })}
                        error={errors.date}
                    />
                </div>
                <div className="flex gap-4 mb-6">
                    <Input
                        id="name"
                        className="flex-[3] min-w-0"
                        value={form.name}
                        label="نام و نام خانوادگی مشتری"
                        placeholder="علی نادری"
                        list="customer-names"
                        autoComplete="off"
                        onChange={(e) => changeName(e.target.value)}
                        error={errors.name}
                    />
                    <Select
                        id="gender"
                        className="flex-[2] min-w-0"
                        label="جنسیت"
                        value={form.gender}
                        onChange={field("gender")}
                        options={GENDERS.map((g) => [g, g])}
                    />
                </div>
                <datalist id="customer-names">
                    {[...new Set(customers.map((c) => c.name))].map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
                <datalist id="product-names">
                    {[...new Set(products.map((p) => p.productName))].map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>

                <div className="border rounded-xl px-3 flex flex-col mt-10">
                    <span className="w-fit px-2 tracking-wide text-gray-700 font-bold mb-2 bg-white -mt-3">
                        اطلاعات محصولات
                    </span>
                    <div className="flex flex-col gap-3">
                        {form.items.map((item, index) => (
                            <ProductCard
                                key={item.id}
                                item={item}
                                index={index}
                                count={form.items.length}
                                catalog={products}
                                errors={errors}
                                onChange={(changes) => updateItem(item.id, changes)}
                                onRemove={() => removeItem(item.id)}
                                onMove={(step) => moveItem(index, step)}
                            />
                        ))}
                    </div>
                    <button
                        type="button"
                        className="relative after:absolute after:-inset-2 -mb-4 mt-3 rounded-md inline-block w-fit bg-white text-primary border border-primary px-4 py-2 text-xs"
                        onClick={addItem}
                    >
                        + افزودن
                    </button>
                </div>

                <button
                    type="button"
                    aria-expanded={showMore}
                    aria-controls="more-info"
                    className="relative after:absolute after:-inset-3 flex items-center gap-2 mt-10 text-primary text-sm font-bold"
                    onClick={() => setShowMore(!showMore)}
                >
                    <FontAwesomeIcon
                        icon={faAngleDown}
                        className={"transition-transform duration-300 " + (showMore ? "rotate-180" : "")}
                    />
                    تخفیف، مالیات، حمل و اطلاعات بیشتر
                </button>
                <AnimateHeight id="more-info" height={showMore ? "auto" : 0} className="mb-32">
                    <div className="flex flex-col gap-4 pt-4">
                        <div className="flex gap-4">
                            {form.discountType === "percent" ? (
                                <DecimalInput
                                    className="flex-[3] min-w-0"
                                    id="discount"
                                    label="تخفیف (درصد)"
                                    placeholder="10"
                                    value={form.discount}
                                    onChange={(discount) => update({ discount })}
                                    error={errors.discount}
                                />
                            ) : (
                                <MoneyInput
                                    className="flex-[3] min-w-0"
                                    id="discount"
                                    label="تخفیف (تومان)"
                                    placeholder="500,000"
                                    value={form.discount}
                                    onChange={(discount) => update({ discount })}
                                    error={errors.discount}
                                />
                            )}
                            <Select
                                className="flex-[2] min-w-0"
                                id="discount_type"
                                label="نوع تخفیف"
                                value={form.discountType}
                                onChange={(e) => update({ discountType: e.target.value, discount: "" })}
                                options={[
                                    ["amount", "مبلغ"],
                                    ["percent", "درصد"],
                                ]}
                            />
                        </div>
                        <div className="flex gap-4">
                            <MoneyInput
                                className="flex-[3] min-w-0"
                                id="shipping"
                                label="هزینه حمل (تومان)"
                                placeholder="1,000,000"
                                value={form.shipping}
                                onChange={(shipping) => update({ shipping })}
                            />
                            <DecimalInput
                                className="flex-[2] min-w-0"
                                id="tax"
                                label="مالیات (درصد)"
                                placeholder="10"
                                value={form.taxPercent}
                                onChange={(taxPercent) => update({ taxPercent })}
                                error={errors.taxPercent}
                            />
                        </div>
                        <div className="flex gap-4">
                            <Input
                                className="flex-[3] min-w-0"
                                id="phone"
                                type="tel"
                                ltr
                                label="تلفن مشتری"
                                placeholder="09120000000"
                                value={form.phone}
                                onChange={(e) => update({ phone: toEnglishDigits(e.target.value) })}
                            />
                            <Select
                                className="flex-[2] min-w-0"
                                id="status"
                                label="وضعیت"
                                value={form.status}
                                onChange={field("status")}
                                options={Object.entries(STATUSES)}
                            />
                        </div>
                        <TextArea id="address" rows={2} label="آدرس مشتری" value={form.address} onChange={field("address")} />
                        <TextArea
                            id="notes"
                            label="توضیحات (زیر جمع کل چاپ می‌شود)"
                            value={form.notes}
                            onChange={field("notes")}
                        />
                        {totals.total > 0 && (
                            <div className="bg-gray-100 rounded-lg p-4 flex flex-col gap-2 text-xs text-gray-700">
                                <SummaryLine label="جمع محصولات" value={formatToman(totals.subtotal)} />
                                {totals.discount > 0 && (
                                    <SummaryLine label="تخفیف" value={`${formatToman(totals.discount)} −`} />
                                )}
                                {totals.tax > 0 && <SummaryLine label="مالیات" value={formatToman(totals.tax)} />}
                                {totals.shipping > 0 && (
                                    <SummaryLine label="هزینه حمل" value={formatToman(totals.shipping)} />
                                )}
                                <p className="border-t pt-2 font-bold leading-relaxed">
                                    {numberToWords(totals.total)} تومان
                                </p>
                            </div>
                        )}
                    </div>
                </AnimateHeight>

                <div className="fixed bottom-0 right-0 w-full z-10">
                    <AnimateHeight height={saved || restored ? "auto" : 0}>
                        <div className="bg-primary/90 backdrop-blur-lg text-center text-xs px-4 py-1 text-white flex flex-wrap justify-center gap-x-3">
                            {saved ? (
                                <span>
                                    شما در حال ویرایش صورتحساب شماره{" "}
                                    <span dir="ltr">{toPersianDigits(saved.number)}</span> می‌باشید
                                </span>
                            ) : (
                                <span>پیش‌نویس قبلی شما بازیابی شد</span>
                            )}
                            {restored ? (
                                <button type="button" className="font-bold underline relative after:absolute after:-inset-x-3 after:-top-3 after:-bottom-1" onClick={discardDraft}>
                                    {invoice ? "لغو تغییرات" : "شروع از نو"}
                                </button>
                            ) : (
                                saved &&
                                !dirty && (
                                    <button type="button" className="font-bold underline relative after:absolute after:-inset-x-3 after:-top-3 after:-bottom-1" onClick={onNew}>
                                        فاکتور جدید
                                    </button>
                                )
                            )}
                        </div>
                    </AnimateHeight>

                    <div className="justify-between flex items-center bg-white/70 backdrop-blur-lg border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                        <div className="flex items-center">
                            {file ? (
                                <>
                                    <button type="button" className={mainButton} onClick={() => downloadFile(file)}>
                                        دانلود
                                    </button>
                                    {canShare() && (
                                        <button
                                            type="button"
                                            aria-label="اشتراک‌گذاری"
                                            title="اشتراک‌گذاری"
                                            className={iconButton}
                                            onClick={() =>
                                                shareFile(file).catch(() =>
                                                    showToast("اشتراک‌گذاری انجام نشد. فایل را دانلود کنید.", {
                                                        error: true,
                                                    })
                                                )
                                            }
                                        >
                                            <FontAwesomeIcon icon={faShareNodes} />
                                        </button>
                                    )}
                                    {canPreview() && <button
                                        type="button"
                                        aria-label="پیش‌نمایش"
                                        title="پیش‌نمایش"
                                        className={iconButton}
                                        onClick={() => {
                                            const url = URL.createObjectURL(file);
                                            window.open(url, "_blank");
                                            setTimeout(() => URL.revokeObjectURL(url), 60_000);
                                        }}
                                    >
                                        <FontAwesomeIcon icon={faEye} />
                                    </button>}
                                </>
                            ) : (
                                <>
                                    <button
                                        type="submit"
                                        disabled={building}
                                        className={mainButton + (building ? "animate-pulse" : "")}
                                    >
                                        {building ? "درحال ساخت..." : "ساخت PDF"}
                                    </button>
                                    {!building && (dirty || !saved) && (
                                        <button
                                            type="button"
                                            className="px-4 py-2.5 text-sm font-semibold text-primary"
                                            onClick={() => save() && showToast("فاکتور ذخیره شد")}
                                        >
                                            ذخیره
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                        <span data-testid="total">{formatToman(totals.total)}</span>
                    </div>
                </div>
            </form>
            {pickingDate && (
                <DatePicker
                    value={form.date}
                    onClose={() => setPickingDate(false)}
                    onSelect={(date) => {
                        update({ date });
                        setPickingDate(false);
                    }}
                />
            )}
        </div>
    );
}
