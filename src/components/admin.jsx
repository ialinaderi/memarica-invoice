// Small pieces shared by the admin pages.
import { faBan, faCheck, faCheckDouble, faClock, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { STATUSES } from "../lib/invoice";

export const solidButton =
    "inline-flex items-center justify-center gap-2 rounded-full bg-moss text-white px-6 py-3 text-sm font-bold hover:bg-ink disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const quietButton =
    "inline-flex items-center justify-center gap-2 rounded-full bg-sage text-ink px-5 py-3 text-sm hover:bg-primary hover:text-white disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const LOOK = {
    pending: [faClock, "bg-[#F6EBD9] text-[#7A4E12]"],
    approved: [faCheck, "bg-[#E2EBF1] text-[#2D5169]"],
    paid: [faCheckDouble, "bg-[#DCEDE1] text-[#235A39]"],
    canceled: [faBan, "bg-[#F3E3E0] text-[#833A31]"],
};
export const statusLook = (status) => LOOK[status][1];
export const StatusIcon = ({ status }) => <FontAwesomeIcon icon={LOOK[status][0]} />;

export const StatusBadge = ({ status }) => (
    <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs whitespace-nowrap ${statusLook(status)}`}
    >
        <StatusIcon status={status} />
        {STATUSES[status]}
    </span>
);

export const SearchBox = ({ value, onChange, placeholder }) => (
    <div className="relative">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute right-4 top-1/2 -translate-y-1/2 text-primary" />
        <input
            type="search"
            aria-label="جستجو"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-full bg-mist border border-transparent focus:border-primary focus:bg-white focus:outline-none pr-11 pl-5 py-3 text-base placeholder:text-sm placeholder:text-gray-500"
        />
    </div>
);

export const Empty = ({ title, children }) => (
    <div className="py-16 text-center">
        <img src="/logo192.png" alt="" className="w-20 h-20 mx-auto opacity-40" />
        <p className="font-dana font-extrabold text-lg mt-6">{title}</p>
        {children && <div className="text-sm text-moss mt-2 leading-loose">{children}</div>}
    </div>
);
