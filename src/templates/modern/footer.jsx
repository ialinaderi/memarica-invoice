import { Image, Text, View } from "@react-pdf/renderer";

const Footer = ({ contact, page, pageCount }) => (
    <View style={{ marginRight: "-28vw", paddingVertical: 20 }}>
        <Image
            src={"/assets/main-full-typography-green.png"}
            style={{ height: 24, objectFit: "contain" }}
        />
        {contact.length || pageCount > 1 ? (
            <View
                style={{
                    position: "absolute",
                    top: 47,
                    left: 0,
                    right: 0,
                    flexDirection: "row-reverse",
                    justifyContent: "center",
                    fontSize: 7,
                    color: "#6D7C69",
                }}
            >
                {contact.map((text) => (
                    <Text key={text} style={{ direction: "rtl", textAlign: "right", marginHorizontal: 6 }}>
                        {text}
                    </Text>
                ))}
                {pageCount > 1 ? (
                    <Text style={{ direction: "rtl", textAlign: "right", marginHorizontal: 6 }}>
                        {`صفحه ${page} از ${pageCount}`}
                    </Text>
                ) : null}
            </View>
        ) : null}
    </View>
);

export default Footer;
