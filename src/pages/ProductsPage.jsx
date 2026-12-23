import { useMemo } from "react";
import Input, { MoneyInput, Select } from "../components/Input";
import ListPage from "../components/ListPage";
import { formatNumber, formatToman, parseNumber } from "../lib/digits";
import { UNITS } from "../lib/invoice";
import { deleteProduct, saveProduct, useStore } from "../store";

const keyOf = ({ productName, brand, unit }) => JSON.stringify([productName, brand, unit]);

export default function ProductsPage() {
    const { products, invoices } = useStore();
    const sold = useMemo(() => {
        const amounts = new Map();
        for (const invoice of invoices) {
            if (invoice.status === "canceled") continue;
            for (const item of invoice.items)
                amounts.set(keyOf(item), (amounts.get(keyOf(item)) ?? 0) + (parseNumber(item.quantity) ?? 0));
        }
        return amounts;
    }, [invoices]);

    return (
        <ListPage
            title="محصولات"
            addLabel="افزودن محصول"
            countLabel="محصول"
            searchPlaceholder="نام یا برند"
            emptyTitle="هنوز محصولی ندارید"
            emptyText="با ذخیرهٔ هر فاکتور، محصولات آن با آخرین قیمت به این فهرست اضافه می‌شوند."
            entries={products}
            blank={() => ({ productName: "", brand: "", price: "", unit: UNITS[0] })}
            nameField="productName"
            searchFields={["productName", "brand"]}
            onSave={saveProduct}
            onDelete={deleteProduct}
            renderEntry={(product) => (
                <span className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_10rem_12rem_12rem] items-center gap-x-4 gap-y-1.5">
                    <span className="font-bold min-w-0 break-words">{product.productName}</span>
                    <span className="text-left lg:order-last">
                        <span className="block font-dana font-extrabold">
                            {product.price ? formatToman(parseNumber(product.price)) : "بدون قیمت"}
                        </span>
                        <span className="block text-xs text-moss mt-1">هر {product.unit}</span>
                    </span>
                    <span className="text-sm text-moss">{product.brand}</span>
                    <span className="text-xs text-moss text-left lg:text-right">
                        {sold.has(keyOf(product)) && `${formatNumber(sold.get(keyOf(product)))} ${product.unit} در فاکتورها`}
                    </span>
                </span>
            )}
            renderFields={(values, set, error) => (
                <>
                    <Input id="productName" label="نام محصول" value={values.productName} error={error} onChange={(e) => set({ productName: e.target.value })} />
                    <Input id="brand" label="برند" value={values.brand} onChange={(e) => set({ brand: e.target.value })} />
                    <div className="flex gap-4">
                        <MoneyInput className="flex-1 min-w-0" id="price" label="قیمت (تومان)" value={values.price} onChange={(price) => set({ price })} />
                        <Select className="flex-1 min-w-0" id="unit" label="واحد" value={values.unit} options={[...new Set([...UNITS, values.unit])].map((u) => [u, u])} onChange={(e) => set({ unit: e.target.value })} />
                    </div>
                </>
            )}
        />
    );
}
