import { faAngleDown, faAngleUp, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatToman, parseNumber } from "../lib/digits";
import { itemTotal, UNITS } from "../lib/invoice";
import Input, { DecimalInput, MoneyInput, Select } from "./Input";

const IconButton = ({ icon, label, ...rest }) => (
    <button
        type="button"
        aria-label={label}
        title={label}
        className="w-10 h-10 flex items-center justify-center text-gray-500 disabled:opacity-25"
        {...rest}
    >
        <FontAwesomeIcon icon={icon} />
    </button>
);

/**
 * One product of the invoice. Holds no state: `onChange` receives only the
 * changed fields, and the form owns the data.
 */
export default function ProductCard({ item, index, count, catalog, errors, onChange, onRemove, onMove }) {
    const { id, productName, brand, price, quantity, unit } = item;
    const complete = parseNumber(price) && parseNumber(quantity);
    const units = UNITS.includes(unit) ? UNITS : [...UNITS, unit];

    function changeName(name) {
        const known = catalog.find((p) => p.productName === name);
        // Fill in the rest from last time, but never over something already typed.
        if (known && !brand && !price)
            onChange({ productName: name, brand: known.brand, price: known.price, unit: known.unit });
        else onChange({ productName: name });
    }

    return (
        <div
            data-testid="product-card"
            className={
                "relative bg-gray-100 transition-all duration-400 p-5 rounded-lg w-full border " +
                (complete ? "border-primary" : "")
            }
        >
            {count > 1 && (
                <div className="absolute top-1 left-2 flex text-sm">
                    <IconButton icon={faAngleUp} label="انتقال به بالا" disabled={index === 0} onClick={() => onMove(-1)} />
                    <IconButton icon={faAngleDown} label="انتقال به پایین" disabled={index === count - 1} onClick={() => onMove(1)} />
                    <IconButton icon={faTrash} label="حذف محصول" onClick={onRemove} />
                </div>
            )}
            <Input
                value={productName}
                onChange={(e) => changeName(e.target.value)}
                label="نام محصول"
                id={"product_name" + id}
                placeholder="ترمووود"
                list="product-names"
                autoComplete="off"
                error={errors[`${id}.productName`]}
            />
            <div className={!productName && !price && !quantity && !brand ? "hidden" : ""}>
                <div className="flex gap-3 mt-4">
                    <Input
                        className="flex-1 min-w-0"
                        value={brand}
                        onChange={(e) => onChange({ brand: e.target.value })}
                        label="برند"
                        id={"brand" + id}
                        placeholder="فنلاندی"
                    />
                    <MoneyInput
                        className="flex-1 min-w-0"
                        value={price}
                        onChange={(value) => onChange({ price: value })}
                        label="قیمت"
                        id={"price" + id}
                        placeholder="1,500,000"
                        error={errors[`${id}.price`]}
                    />
                </div>
                <div className="flex gap-3 mt-4">
                    <DecimalInput
                        className="flex-1 min-w-0"
                        value={quantity}
                        onChange={(value) => onChange({ quantity: value })}
                        label={`مقدار (${unit})`}
                        id={"quantity" + id}
                        placeholder="34"
                        error={errors[`${id}.quantity`]}
                    />
                    <Select
                        className="flex-1 min-w-0"
                        id={"unit" + id}
                        label="واحد"
                        value={unit}
                        onChange={(e) => onChange({ unit: e.target.value })}
                        options={units.map((u) => [u, u])}
                    />
                </div>
            </div>
            {complete ? (
                <div className="flex justify-between bg-primary text-white text-xs mt-5 -mx-5 -mb-5 py-2 px-5 rounded-br-md rounded-bl-md font-bold">
                    <span>مجموع</span>
                    <span>{formatToman(itemTotal(item))}</span>
                </div>
            ) : null}
        </div>
    );
}
