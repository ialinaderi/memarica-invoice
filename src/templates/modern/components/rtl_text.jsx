import { Text, View } from "@react-pdf/renderer";

function RTLText({ children, margin, style }) {
    const words = String(children).split(/\s+/).filter(Boolean);

    return (
        <View style={{ ...style, flexWrap: "wrap", flexDirection: "row-reverse" }}>
            {words.map((word, idx) => {
                return (
                    <Text style={{ direction: "rtl", textAlign: "right", marginLeft: margin || 2 }} key={idx}>
                        {word}
                    </Text>
                );
            })}
        </View>
    );
}

export default RTLText;
