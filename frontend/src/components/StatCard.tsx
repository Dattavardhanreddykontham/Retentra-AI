type StatCardProps = {
    title: string;
    value: string;
    color?: string;
};

export default function StatCard({
    title,
    value,
    color = "#1E293B",
}: StatCardProps) {
    return (
        <div className="bg-white border border-[#E2E8F0] rounded-x1 p-6 flex-1 min-w-0">
            <p className="text-[#64748B] text-base">{title}</p>

            <h2 className="text-3x1 font-bold mt-3"
            style={{ color }}
            >
                {value}
            </h2>
        </div>
    );
}
