import { Link } from "react-router-dom";
import Input, { Select, TextArea } from "../components/Input";
import ListPage from "../components/ListPage";
import { formatNumber, formatToman, toPersianDigits } from "../lib/digits";
import { computeTotals, customerTitle, GENDERS } from "../lib/invoice";
import { deleteCustomer, saveCustomer, useStore } from "../store";

export default function CustomersPage() {
    const { customers, invoices } = useStore();

    function summary({ name }) {
        const own = invoices.filter((i) => i.name === name && i.status !== "canceled");
        const total = own.reduce((sum, i) => sum + computeTotals(i).total, 0);
        return own.length ? (
            <Link className="text-primary text-xs font-bold" to={`/history?q=${encodeURIComponent(name)}`}>
                {formatNumber(own.length)} فاکتور، {formatToman(total)}
            </Link>
        ) : null;
    }

    return (
        <ListPage
            title="مشتری‌ها"
            addLabel="افزودن مشتری"
            emptyText="با ذخیرهٔ هر فاکتور، مشتری آن خودکار به این فهرست اضافه می‌شود."
            entries={customers}
            blank={() => ({ name: "", gender: GENDERS[0], phone: "", address: "" })}
            nameField="name"
            searchFields={["name", "phone", "address"]}
            onSave={saveCustomer}
            onDelete={deleteCustomer}
            renderEntry={(customer) => (
                <div className="flex flex-col gap-1.5">
                    <p className="font-bold">{customerTitle(customer)}</p>
                    {customer.phone && (
                        <a dir="ltr" className="w-fit text-primary" href={`tel:${customer.phone}`}>
                            {toPersianDigits(customer.phone)}
                        </a>
                    )}
                    {customer.address && <p className="text-xs">{customer.address}</p>}
                    {summary(customer)}
                </div>
            )}
            renderFields={(values, set, error) => (
                <>
                    <div className="flex gap-4">
                        <Input className="flex-[3] min-w-0" id="name" label="نام و نام خانوادگی" value={values.name} error={error} onChange={(e) => set({ name: e.target.value })} />
                        <Select className="flex-[2] min-w-0" id="gender" label="جنسیت" value={values.gender} options={GENDERS.map((g) => [g, g])} onChange={(e) => set({ gender: e.target.value })} />
                    </div>
                    <Input id="phone" type="tel" ltr label="تلفن" value={values.phone} onChange={(e) => set({ phone: e.target.value })} />
                    <TextArea id="address" rows={2} label="آدرس" value={values.address} onChange={(e) => set({ address: e.target.value })} />
                </>
            )}
        />
    );
}
