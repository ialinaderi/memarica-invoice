import { Text, View } from "@react-pdf/renderer";
import { numberToWords, parseNumber } from "../../lib/digits";
import { itemTotal } from "../../lib/invoice";
import { EXTRA_LINE_HEIGHT, PAYMENT_LINE_HEIGHT, ROW_HEIGHT } from "../../lib/pagination";
import RTLText from "./components/rtl_text";

const format = (value) => (value ? value.toLocaleString("en-US") : "—");

const ExtraLine = ({ label, value }) => (
    <View
        style={{
            height: EXTRA_LINE_HEIGHT,
            marginRight: "30vw",
            paddingHorizontal: 30,
            flexDirection: "row-reverse",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 10,
            color: "#6D7C69",
        }}
    >
        <RTLText>{label}</RTLText>
        <Text>{value}</Text>
    </View>
);

const PaymentLine = ({ label, value, rtl }) => (
    <View
        style={{
            height: PAYMENT_LINE_HEIGHT,
            marginRight: "30vw",
            paddingHorizontal: 30,
            flexDirection: "row-reverse",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 10,
            color: "#6D7C69",
        }}
    >
        <RTLText>{label}</RTLText>
        {rtl ? (
            <RTLText style={{ fontWeight: 600 }}>{value}</RTLText>
        ) : (
            <Text style={{ fontWeight: 600 }}>{value}</Text>
        )}
    </View>
);

// Clears the sidebar, which this column runs underneath.
const smallText = {
    marginTop: 4,
    marginLeft: 20,
    marginRight: 80,
    color: "#6D7C69",
};

/**
 * One page of the products table. `rows` holds the products of this page (null
 * for an empty row); `totals` is only given for the last page.
 */
const Main = ({ rows, firstRow, totals, extraLines, thanks, payment, notes, amountInWords }) => {
    const list = rows.map((element, index) => {
        const row = firstRow + index;
        const productName = element?.productName;
        const brand = element?.brand;
        const unit = element?.unit ?? "";
        const quantity = format(element && parseNumber(element.quantity));
        const price = format(element && parseNumber(element.price));
        const total = format(element && itemTotal(element));

        return (
            <View
                key={row}
                style={{
                    minHeight: ROW_HEIGHT,
                    marginLeft: 10,
                    borderBottomWidth: 0.5,
                    borderBottomStyle: "solid",
                    borderBottomColor: "#a1a1a1",
                    flexDirection: "row-reverse",
                    fontSize: 11,
                    fontWeight: 400,
                }}
            >
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 60,
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                    }}
                >
                    <Text>{row}</Text>
                </View>
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 130,
                        paddingHorizontal: 10,
                        justifyContent: "center",
                    }}
                >
                    <RTLText>{productName ? productName : "——"}</RTLText>
                </View>
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 60,
                        paddingHorizontal: 10,
                        justifyContent: "center",
                    }}
                >
                    <RTLText>{brand ? brand : "—"}</RTLText>
                </View>
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 80,
                        paddingHorizontal: 10,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <Text>{price}</Text>
                </View>
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 80,
                        paddingHorizontal: 10,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <RTLText>{quantity}</RTLText>
                    <View
                        style={{
                            flexDirection: "row",
                            fontSize: 6,
                            fontWeight: 400,
                        }}
                    >
                        <Text>{unit}</Text>
                    </View>
                </View>
                <View
                    style={{
                        minHeight: ROW_HEIGHT,
                        width: 80,
                        paddingHorizontal: 10,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <Text>{total}</Text>
                </View>
            </View>
        );
    });

    return (
        <View
            style={{
                color: "black",
                flex: 1,
                marginTop: 80,
                marginRight: -60,
            }}
        >
            <View
                style={{
                    marginLeft: 10,
                    flexDirection: "row-reverse",
                    fontSize: 11,
                    fontWeight: 700,
                }}
            >
                <View
                    style={{
                        width: 60,
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <RTLText>ردیف</RTLText>
                </View>
                <View
                    style={{
                        width: 130,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        justifyContent: "center",
                    }}
                >
                    <RTLText>نام کالا</RTLText>
                </View>
                <View
                    style={{
                        width: 60,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        justifyContent: "center",
                    }}
                >
                    <RTLText>برند</RTLText>
                </View>
                <View
                    style={{
                        width: 80,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <RTLText>قیمت</RTLText>
                    <View
                        style={{
                            flexDirection: "row",
                            fontSize: 6,
                            fontWeight: 400,
                        }}
                    >
                        <Text>(</Text>
                        <Text>تومان</Text>
                        <Text>)</Text>
                    </View>
                </View>
                <View
                    style={{
                        width: 70,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <RTLText>مقدار</RTLText>
                </View>
                <View
                    style={{
                        width: 80,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        alignItems: "center",
                        flexDirection: "row-reverse",
                    }}
                >
                    <RTLText>مجموع</RTLText>
                    <View
                        style={{
                            flexDirection: "row",
                            fontSize: 6,
                            fontWeight: 400,
                        }}
                    >
                        <Text>(</Text>
                        <Text>تومان</Text>
                        <Text>)</Text>
                    </View>
                </View>
            </View>
            {list}
            {totals ? (
                <>
                    {extraLines.length ? <View style={{ height: 40 }} /> : null}
                    {extraLines.map(({ label, value }) => (
                        <ExtraLine key={label} label={label} value={value} />
                    ))}
                    <View
                        style={{
                            color: "white",
                            marginTop: extraLines.length ? 10 : 50,
                            fontWeight: 700,
                            marginRight: "30vw",
                            fontSize: 14,
                            flexDirection: "row-reverse",
                            justifyContent: "space-between",
                            backgroundColor: "#6D7C69",
                            paddingHorizontal: 30,
                            paddingVertical: 18,
                            borderBottomRightRadius: 99,
                            borderTopRightRadius: 99,
                        }}
                    >
                        <View style={{ flexDirection: "row-reverse" }}>
                            <Text>مجموع کل</Text>
                            <View
                                style={{
                                    flexDirection: "row",
                                    fontSize: 8,
                                    fontWeight: 400,
                                    alignItems: "center",
                                    marginTop: 5,
                                    marginRight: 3,
                                }}
                            >
                                <Text>(</Text>
                                <Text>تومان</Text>
                                <Text>)</Text>
                            </View>
                        </View>
                        <View>
                            <Text>{totals.total.toLocaleString("en-US")}</Text>
                        </View>
                    </View>
                    <View
                        style={{
                            marginRight: "30vw",
                            alignItems: "center",
                        }}
                    >
                        {thanks.map((line, index) => (
                            <Text
                                key={index}
                                style={{
                                    display: "flex",
                                    direction: "rtl",
                                    textAlign: "right",
                                    justifyContent: "center",
                                    alignItems: "center",
                                    color: "#6D7C69",
                                    fontSize: 12,
                                    marginTop: index ? 2 : 8,
                                }}
                            >
                                {line}
                            </Text>
                        ))}
                    </View>
                    {payment.length ? (
                        <View style={{ marginTop: 8 }}>
                            {payment.map((line) => (
                                <PaymentLine key={line.label} {...line} />
                            ))}
                        </View>
                    ) : null}
                    {amountInWords ? (
                        <RTLText style={{ ...smallText, fontSize: 9 }}>
                            {`${numberToWords(totals.total)} تومان`}
                        </RTLText>
                    ) : null}
                    {notes.map((line, index) => (
                        <RTLText key={index} style={{ ...smallText, fontSize: 9 }}>
                            {line}
                        </RTLText>
                    ))}
                </>
            ) : null}
        </View>
    );
};

export default Main;
