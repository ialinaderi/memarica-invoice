import { useRef, useState } from "react";
import Header from "../components/Header";
import Input, { DecimalInput, TextArea } from "../components/Input";
import { cleanNumber, formatNumber, parseNumber } from "../lib/digits";
import { DEFAULT_SETTINGS, STATUSES } from "../lib/invoice";
import { todayJalali } from "../lib/jalali";
import { downloadFile } from "../lib/pdf";
import { toCsv } from "../lib/reports";
import { exportBackup, getState, importBackup, saveSettings, useStore } from "../store";
import { showToast } from "../toast";

const outline = "rounded-md bg-white text-primary border border-primary px-4 py-2.5 text-sm";

export default function SettingsPage() {
    const { settings } = useStore();
    const [form, setForm] = useState(settings);
    const [taxError, setTaxError] = useState("");
    const fileInput = useRef(null);
    const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
    const stamp = todayJalali().replaceAll("/", "-");

    function submit(e) {
        e.preventDefault();
        if (parseNumber(form.taxPercent) > 100) return setTaxError("بیشتر از ۱۰۰ درصد نمی‌شود");
        setTaxError("");
        try {
            saveSettings(form);
            showToast("تنظیمات ذخیره شد");
        } catch {
            showToast("ذخیره نشد. حافظهٔ مرورگر پر یا غیرفعال است.", { error: true });
        }
    }

    async function restore(e) {
        const [file] = e.target.files;
        // Lets the same file be chosen again.
        e.target.value = "";
        if (!file) return;
        try {
            const { added, updated } = importBackup(await file.text());
            setForm(getState().settings);
            showToast(`${formatNumber(added)} فاکتور اضافه و ${formatNumber(updated)} فاکتور به‌روز شد`);
        } catch (error) {
            const full = error.name === "QuotaExceededError";
            showToast(full ? "حافظهٔ مرورگر پر است." : error.message, { error: true });
        }
    }

    return (
        <>
            <Header back textHeader="تنظیمات و پشتیبان" />
            <main className="container max-w-xl flex flex-col gap-10 pt-20 pb-10">
                <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
                    <h2 className="text-gray-700 font-bold">اطلاعات فروشگاه</h2>
                    <p className="text-xs text-gray-500 -mt-2">اگر پر شوند، پایین صفحهٔ PDF چاپ می‌شوند.</p>
                    <div className="flex gap-4">
                        <Input className="flex-1 min-w-0" id="phone" type="tel" ltr label="تلفن" value={form.phone} onChange={set("phone")} />
                        <Input className="flex-1 min-w-0" id="website" ltr label="سایت یا اینستاگرام" value={form.website} onChange={set("website")} />
                    </div>
                    <Input id="address" label="آدرس" value={form.address} onChange={set("address")} />

                    <h2 className="text-gray-700 font-bold mt-4">فاکتور</h2>
                    <div className="flex gap-4">
                        <Input
                            className="flex-1 min-w-0"
                            id="firstNumber"
                            type="tel"
                            ltr
                            label="اولین شماره هر ماه"
                            value={form.firstNumber}
                            onChange={(e) =>
                                setForm((f) => ({ ...f, firstNumber: cleanNumber(e.target.value, { decimals: false }) }))
                            }
                        />
                        <DecimalInput
                            className="flex-1 min-w-0"
                            id="taxPercent"
                            label="مالیات پیش‌فرض (درصد)"
                            placeholder="0"
                            value={form.taxPercent}
                            error={taxError}
                            onChange={(taxPercent) => setForm((f) => ({ ...f, taxPercent }))}
                        />
                    </div>
                    <TextArea id="terms" rows={6} label="شرایط فروش (هر خط یک مورد)" value={form.terms} onChange={set("terms")} />
                    {form.terms !== DEFAULT_SETTINGS.terms && (
                        <button
                            type="button"
                            className="text-primary text-xs font-bold w-fit"
                            onClick={() => setForm((f) => ({ ...f, terms: DEFAULT_SETTINGS.terms }))}
                        >
                            بازگشت به متن پیش‌فرض
                        </button>
                    )}
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            className="accent-primary w-4 h-4"
                            checked={form.amountInWords}
                            onChange={(e) => setForm((f) => ({ ...f, amountInWords: e.target.checked }))}
                        />
                        چاپ مبلغ به حروف در PDF
                    </label>
                    <button type="submit" className="rounded-md w-fit bg-primary px-5 py-2.5 text-sm font-semibold text-white">
                        ذخیره تنظیمات
                    </button>
                </form>

                <section className="flex flex-col gap-4">
                    <h2 className="text-gray-700 font-bold">پشتیبان‌گیری</h2>
                    <p className="text-xs text-gray-500 leading-relaxed -mt-2">
                        اطلاعات فقط روی همین دستگاه ذخیره می‌شود. مرتب نسخهٔ پشتیبان بگیرید و جای دیگری نگه دارید.
                        بازیابی، فاکتورهای فعلی را پاک نمی‌کند و فقط موارد جدید را اضافه می‌کند.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            className={outline}
                            onClick={() =>
                                downloadFile(new Blob([exportBackup()], { type: "application/json" }), `memarica-backup-${stamp}.json`)
                            }
                        >
                            دریافت پشتیبان
                        </button>
                        <button type="button" className={outline} onClick={() => fileInput.current.click()}>
                            بازیابی از فایل
                        </button>
                        <button
                            type="button"
                            className={outline}
                            onClick={() =>
                                downloadFile(
                                    new Blob([toCsv(getState().invoices, STATUSES)], { type: "text/csv" }),
                                    `memarica-invoices-${stamp}.csv`
                                )
                            }
                        >
                            خروجی اکسل (CSV)
                        </button>
                        <input ref={fileInput} type="file" accept=".json,application/json" aria-label="فایل پشتیبان" className="hidden" onChange={restore} />
                    </div>
                </section>
            </main>
        </>
    );
}
