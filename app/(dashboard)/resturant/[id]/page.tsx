import BusinessProfilePage from "@/components/dashboard/business/business-profile-page";

export default async function RestaurantBusinessProfile({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <BusinessProfilePage type="restaurant" id={id} />;
}
