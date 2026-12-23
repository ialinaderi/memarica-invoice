import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Empty, solidButton } from "../components/admin";
import AdminShell from "../components/AdminShell";
import InvoiceForm from "../components/InvoiceForm";
import { useStore } from "../store";

export default function InvoicePage() {
    const { id } = useParams();
    const { invoices } = useStore();
    const location = useLocation();
    const navigate = useNavigate();
    const [round, setRound] = useState(0);
    const invoice = invoices.find((i) => i.id === id);

    if (id && !invoice)
        return (
            <AdminShell title="ویرایش فاکتور">
                <Empty title="این فاکتور پیدا نشد">
                    <Link className={solidButton + " mt-4"} to="/history">
                        همه فاکتورها
                    </Link>
                </Empty>
            </AdminShell>
        );
    return (
        <InvoiceForm
            // A new key gives the form a fresh start, also when "+" is tapped on
            // this page. Unsaved work comes back from its draft.
            key={`${id ?? location.key}-${round}`}
            invoice={invoice}
            onNew={() => {
                setRound(round + 1);
                navigate("/");
            }}
        />
    );
}
