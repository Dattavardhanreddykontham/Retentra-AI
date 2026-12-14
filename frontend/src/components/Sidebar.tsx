const menuItems = [
    "Dashboard",
    "Customers",
    "Predictions",
    "Simulator",
    "CSV Upload",
    "History",
];

type SidebarProps ={
    activePage: string;
    onPageChange: (page: string) => void;
};

export default function Sidebar({ activePage, onPageChange }: SidebarProps) {
    return (
        <aside className="w-[250px] min-h-screen bg-[#0F172A] text-white p-4 shrink-0">
            <h1 className="text-2xl font-bold px-2 mt-3 mb-16">Retentra AI</h1>

            <nav className="space-y-3">
                {menuItems.map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => onPageChange(item)}
                        className={`block w-full text-left px-6 py-3 rounded-lg transition-colors ${
                            activePage === item
                            ? "bg-[#0D9488] text-white"
                            : "text-slate-300 hover:bg-slate-800"
                        }`}
                >
                    {item}
                </button>
                ))}
            </nav>
            </aside>
    );
}
