import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "../components/Header";
import InvoiceForm from "../components/InvoiceForm";
import { useStore } from "../store";

export default function InvoicePage() {
    const { id } = useParams();
    const { invoices } = useStore();
    const navigate = useNavigate();
    const [round, setRound] = useState(0);
    const invoice = invoices.find((i) => i.id === id);

    return (
        <>
            <Header />
            {id && !invoice ? (
                <p className="pt-32 text-center text-gray-500 text-sm">این فاکتور پیدا نشد.</p>
            ) : (
                <InvoiceForm
                    // A new key gives the form a fresh start.
                    key={`${id ?? "new"}-${round}`}
                    invoice={invoice}
                    onNew={() => {
                        setRound(round + 1);
                        navigate("/");
                    }}
                />
            )}
        </>
    );
}
