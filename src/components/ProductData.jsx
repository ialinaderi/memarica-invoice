import { formatNumber, formatToman, parseNumber } from "../lib/digits";
import { itemTotal } from "../lib/invoice";

export default function ProductData({ item }) {
    const { productName, brand, quantity, unit, price } = item;
    return (
        <div className="flex flex-col w-full text-gray-700 bg-white rounded py-3 px-4 leading-tight gap-5 overflow-hidden">
            <div>
                <span className="text-xs font-bold">نام محصول</span>
                <p className="mt-1">{productName}</p>
            </div>
            <div className="opacity-70 grid grid-cols-3 gap-3">
                <div>
                    <span className="text-xs font-bold">برند</span>
                    <p className="mt-1">{brand ? brand : "——"}</p>
                </div>
                <div>
                    <span className="text-xs font-bold">مقدار</span>
                    <p className="mt-1">{`${formatNumber(parseNumber(quantity))} ${unit}`}</p>
                </div>
                <div>
                    <span className="text-xs font-bold">قیمت</span>
                    <p className="mt-1">{formatToman(parseNumber(price))}</p>
                </div>
            </div>
            <div className="bg-gray-50 -mx-4 -mb-3 px-4 py-2">
                <span className="text-xs font-bold">مجموع</span>
                <p className="mt-1 font-medium">{formatToman(itemTotal(item))}</p>
            </div>
        </div>
    );
}
