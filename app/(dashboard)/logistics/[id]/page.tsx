import BusinessProfilePage from "@/components/dashboard/business/business-profile-page";

export default async function RiderBusinessProfile({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <BusinessProfilePage type="rider" id={id} />;
}
