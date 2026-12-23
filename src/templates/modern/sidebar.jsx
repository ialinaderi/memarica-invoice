import { Text, View } from "@react-pdf/renderer";
import { customerTitle } from "../../lib/invoice";
import RTLText from "./components/rtl_text";

// Create Document Component
function Sidebar({ customer, terms }) {
    return (
        <View
            style={{
                width: "28vw",
                backgroundColor: "#E1E7DF",
                color: "#6D7C69",
                textAlign: "right",
                zIndex: 1,
            }}
        >
            <Text
                style={{
                    fontSize: 450,
                    fontWeight: 200,
                    opacity: 0.1,
                    marginTop: -50,
                    marginBottom: -200,
                }}
            >
                {"}"}
            </Text>
            <View
                style={{
                    margin: 10,
                    justifyContent: "flex-end",
                    flex: 1,
                    paddingVertical: 4,
                }}
            >
                <View
                    style={{
                        borderBottomWidth: 1,
                        borderBottomStyle: "solid",
                        borderBottomColor: "#6D7C69",
                        marginBottom: 10,
                    }}
                >
                    <Text style={{ direction: "rtl", fontWeight: 700 }}>صورتحساب برای:</Text>
                    <RTLText style={{ fontSize: 16, marginBottom: 10 }}>
                        {customerTitle(customer)}
                    </RTLText>
                    {customer.phone ? (
                        <RTLText style={{ fontSize: 9, marginBottom: 5 }}>
                            {customer.phone}
                        </RTLText>
                    ) : null}
                    {customer.address ? (
                        <RTLText style={{ fontSize: 9, marginBottom: 8 }}>
                            {customer.address}
                        </RTLText>
                    ) : null}
                </View>
                <View
                    style={{
                        fontSize: 8,
                        flexDirection: "row-reverse",
                        flexWrap: "wrap",
                        paddingHorizontal: 2,
                    }}
                >
                    {terms.map((term, index) => (
                        <RTLText key={index} style={{ marginBottom: 5 }}>
                            {term}
                        </RTLText>
                    ))}
                </View>
            </View>
        </View>
    );
}

export default Sidebar;
