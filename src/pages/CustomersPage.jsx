import { useMemo } from "react";
import { Link } from "react-router-dom";
import { quietButton } from "../components/admin";
import Input, { Select, TextArea } from "../components/Input";
import ListPage from "../components/ListPage";
import { formatNumber, formatToman, toPersianDigits } from "../lib/digits";
import { computeTotals, customerTitle, GENDERS } from "../lib/invoice";
import { deleteCustomer, saveCustomer, useStore } from "../store";

const NONE = { count: 0, total: 0 };

export default function CustomersPage() {
    const { customers, invoices } = useStore();
    const purchases = useMemo(() => {
        const byName = new Map();
        for (const invoice of invoices) {
            if (invoice.status === "canceled") continue;
            const { count, total } = byName.get(invoice.name) ?? NONE;
            byName.set(invoice.name, { count: count + 1, total: total + computeTotals(invoice).total });
        }
        return byName;
    }, [invoices]);

    return (
        <ListPage
            title="مشتری‌ها"
            addLabel="افزودن مشتری"
            countLabel="مشتری"
            searchPlaceholder="نام، تلفن یا آدرس"
            emptyTitle="هنوز مشتری ندارید"
            emptyText="با ذخیرهٔ هر فاکتور، مشتری آن خودکار به این فهرست اضافه می‌شود."
            entries={customers}
            blank={() => ({ name: "", gender: GENDERS[0], phone: "", address: "" })}
            nameField="name"
            searchFields={["name", "phone", "address"]}
            onSave={saveCustomer}
            onDelete={deleteCustomer}
            renderEntry={(customer) => {
                const { count, total } = purchases.get(customer.name) ?? NONE;
                return (
                    <span className="grid grid-cols-[1fr_auto] lg:grid-cols-[14rem_9rem_1fr_12rem] items-center gap-x-4 gap-y-1.5">
                        <span className="font-bold min-w-0 break-words">{customerTitle(customer)}</span>
                        <span className="text-left lg:order-last">
                            {count > 0 ? (
                                <>
                                    <span className="block font-dana font-extrabold">{formatToman(total)}</span>
                                    <span className="block text-xs text-moss mt-1">{formatNumber(count)} فاکتور</span>
                                </>
                            ) : (
                                <span className="text-xs text-moss">بدون فاکتور</span>
                            )}
                        </span>
                        <bdi dir="ltr" className="text-sm text-moss text-right col-span-2 lg:col-span-1">
                            {toPersianDigits(customer.phone)}
                        </bdi>
                        <span className="text-xs text-moss truncate col-span-2 lg:col-span-1">{customer.address}</span>
                    </span>
                );
            }}
            renderFields={(values, set, error, saved) => (
                <>
                    <div className="flex gap-4">
                        <Input className="flex-[3] min-w-0" id="name" label="نام و نام خانوادگی" value={values.name} error={error} onChange={(e) => set({ name: e.target.value })} />
                        <Select className="flex-[2] min-w-0" id="gender" label="جنسیت" value={values.gender} options={GENDERS.map((g) => [g, g])} onChange={(e) => set({ gender: e.target.value })} />
                    </div>
                    <Input id="phone" type="tel" ltr label="تلفن" value={values.phone} onChange={(e) => set({ phone: e.target.value })} />
                    <TextArea id="address" rows={2} label="آدرس" value={values.address} onChange={(e) => set({ address: e.target.value })} />
                    {(saved.phone || purchases.has(saved.name)) && (
                        <div className="flex gap-3">
                            {saved.phone && (
                                <a className={quietButton + " flex-1"} href={`tel:${saved.phone}`}>
                                    تماس
                                </a>
                            )}
                            {purchases.has(saved.name) && (
                                <Link className={quietButton + " flex-1"} to={`/history?q=${encodeURIComponent(saved.name)}`}>
                                    فاکتورهای این مشتری
                                </Link>
                            )}
                        </div>
                    )}
                </>
            )}
        />
    );
}
