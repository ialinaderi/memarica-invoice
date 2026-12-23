/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    // Otherwise a tapped button keeps its hover color on phones.
    future: { hoverOnlyWhenSupported: true },
    theme: {
        extend: {
            colors: {
                primary: "#6D7C69",
                // The rest of the invoice's palette, for the admin pages.
                moss: "#4A5747",
                ink: "#262C24",
                sage: "#E1E7DF",
                mist: "#F4F6F3",
            },
            fontFamily: {
                dana: ["Dana", "IRANSansX", "sans-serif"],
                iran: ["IRANSansX", "sans-serif"],
            },
        },
        container: {
            // you can configure the container to be centered
            center: true,

            // or have default horizontal padding
            padding: "1rem",

            // default breakpoints but with 40px removed
            screens: {
                sm: "600px",
                md: "728px",
                lg: "984px",
                xl: "1240px",
                "2xl": "1496px",
            },
        },
    },
    plugins: [],
};
