import BusinessProfilePage from "@/components/dashboard/business/business-profile-page";

export default async function StoreBusinessProfile({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <BusinessProfilePage type="store" id={id} />;
}
