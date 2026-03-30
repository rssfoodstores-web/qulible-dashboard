import { supabase } from "./supabase";

type UpdatableTable = "restaurants" | "riders" | "stores" | "profiles";

const formatDbError = (context: string, error: unknown) => {
    if (!error || typeof error !== "object") {
        return `${context}: ${String(error ?? "Unknown error")}`;
    }

    const err = error as Record<string, unknown>;
    const code = typeof err.code === "string" ? err.code : "UNKNOWN";
    const message = typeof err.message === "string" ? err.message : "Unknown error";
    return `${context}: [${code}] ${message}`;
};

const updateByIdOrThrow = async (
    table: UpdatableTable,
    id: string,
    payload: Record<string, unknown>,
    context: string
) => {
    const { data, error } = await supabase
        .from(table)
        .update(payload)
        .eq("id", id)
        .select("id")
        .maybeSingle();

    if (error) {
        throw new Error(formatDbError(context, error));
    }

    if (!data) {
        throw new Error(`${context}: No record updated. This is usually an RLS permission issue.`);
    }
};

export const approvalService = {
    async approveRestaurant(id: string, ownerId?: string) {
        await updateByIdOrThrow("restaurants", id, { status: "active" }, "Approve restaurant failed");

        if (ownerId) {
            await updateByIdOrThrow("profiles", ownerId, { role: "restaurant" }, "Update owner role failed");
        }
        return true;
    },

    async rejectRestaurant(id: string) {
        await updateByIdOrThrow("restaurants", id, { status: "rejected" }, "Reject restaurant failed");
        return true;
    },

    async approveRider(id: string, userId?: string) {
        await updateByIdOrThrow("riders", id, { status: "active" }, "Approve rider failed");

        if (userId) {
            await updateByIdOrThrow("profiles", userId, { role: "rider" }, "Update rider role failed");
        }
        return true;
    },

    async rejectRider(id: string) {
        await updateByIdOrThrow("riders", id, { status: "rejected" }, "Reject rider failed");
        return true;
    },

    async suspendRestaurant(id: string) {
        await updateByIdOrThrow("restaurants", id, { status: "suspended" }, "Suspend restaurant failed");
        return true;
    },

    async deactivateRestaurant(id: string) {
        await updateByIdOrThrow("restaurants", id, { status: "inactive" }, "Deactivate restaurant failed");
        return true;
    },

    async approveStore(id: string, ownerId?: string) {
        await updateByIdOrThrow("stores", id, { status: "active" }, "Approve store failed");

        if (ownerId) {
            await updateByIdOrThrow("profiles", ownerId, { role: "store" }, "Update store owner role failed");
        }

        return true;
    },

    async rejectStore(id: string) {
        await updateByIdOrThrow("stores", id, { status: "rejected" }, "Reject store failed");
        return true;
    },

    async suspendStore(id: string) {
        await updateByIdOrThrow("stores", id, { status: "suspended" }, "Suspend store failed");
        return true;
    }
};
