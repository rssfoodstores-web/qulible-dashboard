"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { dashboardSections, DashboardSection } from "@/lib/admin-access";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import { Search, Shield, ShieldCheck, ShieldOff, UserCog } from "lucide-react";
import { toast } from "sonner";

type ProfileRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  role: string | null;
  created_at: string | null;
};

type PermissionRow = {
  user_id: string;
  section: DashboardSection;
};

const getName = (profile: ProfileRow) => {
  const fullName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim();
  return fullName || profile.phone_number || profile.id.slice(0, 8);
};

const roleBadgeClass = (role: string | null) => {
  if (role === "admin") return "bg-purple-100 text-purple-700 border-purple-200";
  if (role === "subadmin") return "bg-blue-100 text-blue-700 border-blue-200";
  if (role === "rider") return "bg-amber-100 text-amber-700 border-amber-200";
  if (role === "restaurant" || role === "store") return "bg-emerald-100 text-emerald-700 border-emerald-200";
  return "bg-gray-100 text-gray-600 border-gray-200";
};

export default function SubadminsPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [permissions, setPermissions] = useState<Record<string, DashboardSection[]>>({});
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedSections, setSelectedSections] = useState<DashboardSection[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [{ data: profileRows, error: profileError }, { data: permissionRows, error: permissionError }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,first_name,last_name,phone_number,role,created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("subadmin_permissions")
          .select("user_id,section"),
      ]);

      if (profileError) throw profileError;
      if (permissionError) throw permissionError;

      const nextProfiles = (profileRows || []) as ProfileRow[];
      const nextPermissions = ((permissionRows || []) as PermissionRow[]).reduce<Record<string, DashboardSection[]>>((acc, row) => {
        acc[row.user_id] = [...(acc[row.user_id] || []), row.section];
        return acc;
      }, {});

      setProfiles(nextProfiles);
      setPermissions(nextPermissions);

      const firstManageable = nextProfiles.find((profile) => profile.role === "admin" || profile.role === "subadmin" || profile.role === "user");
      if (!selectedUserId && firstManageable) {
        setSelectedUserId(firstManageable.id);
        setSelectedSections(nextPermissions[firstManageable.id] || []);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load subadmin data");
    } finally {
      setLoading(false);
    }
  }, [selectedUserId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedProfile = useMemo(
    () => profiles.find((profile) => profile.id === selectedUserId) || null,
    [profiles, selectedUserId]
  );

  const filteredProfiles = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return profiles;
    return profiles.filter((profile) => (
      getName(profile).toLowerCase().includes(normalized) ||
      profile.phone_number?.toLowerCase().includes(normalized) ||
      profile.role?.toLowerCase().includes(normalized)
    ));
  }, [profiles, query]);

  const selectProfile = (profile: ProfileRow) => {
    setSelectedUserId(profile.id);
    setSelectedSections(permissions[profile.id] || []);
  };

  const toggleSection = (section: DashboardSection) => {
    setSelectedSections((current) => (
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section]
    ));
  };

  const saveSubadmin = async () => {
    if (!selectedProfile) return;
    if (selectedSections.length === 0) {
      toast.error("Select at least one dashboard section.");
      return;
    }

    try {
      setSaving(true);
      const { error: roleError } = await supabase
        .from("profiles")
        .update({ role: "subadmin" })
        .eq("id", selectedProfile.id);
      if (roleError) throw roleError;

      const { error: deleteError } = await supabase
        .from("subadmin_permissions")
        .delete()
        .eq("user_id", selectedProfile.id);
      if (deleteError) throw deleteError;

      const rows = selectedSections.map((section) => ({
        user_id: selectedProfile.id,
        section,
        granted_by: user?.id || null,
      }));

      const { error: insertError } = await supabase.from("subadmin_permissions").insert(rows);
      if (insertError) throw insertError;

      toast.success("Subadmin access saved");
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save subadmin access");
    } finally {
      setSaving(false);
    }
  };

  const makeFullAdmin = async () => {
    if (!selectedProfile) return;
    if (!confirm(`Make ${getName(selectedProfile)} a full admin?`)) return;

    try {
      setSaving(true);
      const [{ error: roleError }, { error: deleteError }] = await Promise.all([
        supabase.from("profiles").update({ role: "admin" }).eq("id", selectedProfile.id),
        supabase.from("subadmin_permissions").delete().eq("user_id", selectedProfile.id),
      ]);
      if (roleError || deleteError) throw roleError || deleteError;
      toast.success("Full admin access granted");
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not make full admin");
    } finally {
      setSaving(false);
    }
  };

  const removeAdminAccess = async () => {
    if (!selectedProfile) return;
    if (!confirm(`Remove dashboard admin access from ${getName(selectedProfile)}?`)) return;

    try {
      setSaving(true);
      const [{ error: roleError }, { error: deleteError }] = await Promise.all([
        supabase.from("profiles").update({ role: "user" }).eq("id", selectedProfile.id),
        supabase.from("subadmin_permissions").delete().eq("user_id", selectedProfile.id),
      ]);
      if (roleError || deleteError) throw roleError || deleteError;
      toast.success("Dashboard access removed");
      setSelectedSections([]);
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove access");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[520px] flex-col items-center justify-center bg-gray-50">
        <LoadingAnimation className="mb-4 h-28 w-auto" />
        <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#F4821F]">Loading admin access</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#1F2050]">Subadmins</h1>
            <p className="mt-1 text-gray-500">Give staff access to only the dashboard sections they need.</p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
            Full admins can change roles. Subadmins only see granted pages.
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search users or roles..."
                className="pl-9"
              />
            </div>

            <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {filteredProfiles.map((profile) => {
                const isSelected = profile.id === selectedUserId;
                const sectionCount = permissions[profile.id]?.length || 0;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => selectProfile(profile)}
                    className={`w-full rounded-xl border p-3 text-left transition ${isSelected ? "border-[#1F2050] bg-[#1F2050]/5" : "border-gray-100 hover:bg-gray-50"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#1F2050]">{getName(profile)}</p>
                        <p className="truncate text-xs text-gray-500">{profile.phone_number || profile.id}</p>
                      </div>
                      <Badge className={`${roleBadgeClass(profile.role)} border capitalize`}>{profile.role || "user"}</Badge>
                    </div>
                    {profile.role === "subadmin" && (
                      <p className="mt-2 text-xs font-medium text-blue-600">{sectionCount} section{sectionCount === 1 ? "" : "s"} granted</p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            {selectedProfile ? (
              <div className="space-y-6">
                <div className="flex flex-col gap-4 border-b border-gray-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F2050] text-white">
                      <UserCog className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold text-[#1F2050]">{getName(selectedProfile)}</h2>
                      <p className="text-sm text-gray-500">{selectedProfile.phone_number || selectedProfile.id}</p>
                    </div>
                  </div>
                  <Badge className={`${roleBadgeClass(selectedProfile.role)} w-fit border capitalize`}>{selectedProfile.role || "user"}</Badge>
                </div>

                <div>
                  <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h3 className="font-bold text-[#1F2050]">Allowed dashboard sections</h3>
                      <p className="text-sm text-gray-500">Select exactly what this subadmin can open.</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedSections(dashboardSections.map((section) => section.section))}
                      disabled={saving}
                    >
                      Select All
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {dashboardSections.map((section) => (
                      <label
                        key={section.section}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 hover:border-[#1F2050]/30"
                      >
                        <Checkbox
                          checked={selectedSections.includes(section.section)}
                          onCheckedChange={() => toggleSection(section.section)}
                        />
                        <span>
                          <span className="block font-bold text-[#1F2050]">{section.title}</span>
                          <span className="text-sm text-gray-500">{section.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-gray-100 pt-5 md:flex-row">
                  <Button onClick={saveSubadmin} disabled={saving} className="bg-[#1F2050] hover:bg-[#2a2b6b]">
                    <ShieldCheck className="mr-2 h-4 w-4" />
                    Save As Subadmin
                  </Button>
                  <Button onClick={makeFullAdmin} disabled={saving} variant="outline">
                    <Shield className="mr-2 h-4 w-4" />
                    Make Full Admin
                  </Button>
                  <Button onClick={removeAdminAccess} disabled={saving} variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">
                    <ShieldOff className="mr-2 h-4 w-4" />
                    Remove Admin Access
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-dashed border-gray-200 text-sm text-gray-500">
                Select a user to manage access.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
