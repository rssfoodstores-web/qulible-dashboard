import StoreStats from "@/components/dashboard/stores/stats";
import StoreList from "@/components/dashboard/stores/store-list";

const Stores = () => {
    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Store Management</h1>
                    <p className="text-gray-500 mt-1">Review registrations and manage active vendors.</p>
                </div>

                <StoreStats />

                <div className="bg-white/50 backdrop-blur-sm rounded-3xl border border-white p-6 shadow-sm">
                    <StoreList />
                </div>
            </div>
        </div>
    );
}

export default Stores;