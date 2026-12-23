import Input, { MoneyInput, Select } from "../components/Input";
import ListPage from "../components/ListPage";
import { formatToman, parseNumber } from "../lib/digits";
import { UNITS } from "../lib/invoice";
import { deleteProduct, saveProduct, useStore } from "../store";

export default function ProductsPage() {
    const { products } = useStore();
    return (
        <ListPage
            title="محصولات"
            addLabel="افزودن محصول"
            emptyText="با ذخیرهٔ هر فاکتور، محصولات آن با آخرین قیمت به این فهرست اضافه می‌شوند."
            entries={products}
            blank={() => ({ productName: "", brand: "", price: "", unit: UNITS[0] })}
            nameField="productName"
            searchFields={["productName", "brand"]}
            onSave={saveProduct}
            onDelete={deleteProduct}
            renderEntry={(product) => (
                <div className="flex flex-col gap-1.5">
                    <p className="font-bold">
                        {product.productName}
                        {product.brand && <span className="font-normal"> - {product.brand}</span>}
                    </p>
                    <p className="text-xs">
                        {product.price ? `هر ${product.unit}: ${formatToman(parseNumber(product.price))}` : "بدون قیمت"}
                    </p>
                </div>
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
