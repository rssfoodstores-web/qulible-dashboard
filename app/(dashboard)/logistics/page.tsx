import RiderStats from "@/components/dashboard/logistics/rider-stats";
import RiderList from "@/components/dashboard/logistics/rider-list";

const Logistics = () => {
    return (
        <div className="min-h-screen bg-gray-50/50 p-6 space-y-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Rider Management</h1>
                    <p className="text-gray-500 mt-1">Verify driver applications and monitor the delivery network.</p>
                </div>

                <RiderStats />

                <div className="bg-white/50 backdrop-blur-sm rounded-3xl border border-white p-6 shadow-sm">
                    <RiderList />
                </div>
            </div>
        </div>
    );
}

export default Logistics;