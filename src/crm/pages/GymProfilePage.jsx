import React, { useEffect, useState } from "react";
import { client } from "@/api/client";
import { httpClient } from "../../shared/api/httpClient";
import { getSession, startSession } from "../../portal/session";
import { getImageUrl } from "@/utils/imageUrl";
import VerifiedTick from "../../shared/VerifiedTick";
import { useVerified, setVerified, isVerified, CRM_GYM_ID } from "../../shared/verified";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  User,
  Clock,
  Check,
  Camera,
  X,
  ExternalLink,
  Edit2,
  Sparkles,
  Backpack,
} from "lucide-react";
import {
  PageHeader,
  PageSkeleton,
  MobileFullFormPanel,
} from "@/components/ui-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import OperatingHoursManager from "@/components/OperatingHoursManager";
import GymLocationPicker from "@/components/GymLocationPicker";
import {
  AMENITY_MAX_LENGTH,
  SERVICE_AMENITIES,
  FACILITY_AMENITIES,
  THINGS_TO_BRING_AMENITIES,
  COMMON_AMENITIES,
  isServiceAmenity,
  DEFAULT_WEEK_SCHEDULE,
  formatWeeklyScheduleSummary,
} from "@/data";

export { SERVICE_AMENITIES, FACILITY_AMENITIES, COMMON_AMENITIES, isServiceAmenity };

export default function GymProfilePage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const localVerified = useVerified(profile?.id || CRM_GYM_ID);
  const verified = profile != null
    ? Boolean(profile.is_verified ?? profile.verified)
    : localVerified;
  const [loading, setLoading] = useState(false);
  const [editPanelOpen, setEditPanelOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Tab inside mobile edit panel
  const [activeTab, setActiveTab] = useState("basic");
  const [amenityInput, setAmenityInput] = useState("");
  const [amenityEditCategory, setAmenityEditCategory] = useState("services"); // 'services' | 'facilities' | 'things_to_bring'
  const [amenityViewFilter, setAmenityViewFilter] = useState("all"); // 'all' | 'services' | 'facilities' | 'things_to_bring'
  const [catalogOptions, setCatalogOptions] = useState({
    facilities: FACILITY_AMENITIES,
    services: SERVICE_AMENITIES,
    things_to_bring: THINGS_TO_BRING_AMENITIES,
    max_length: AMENITY_MAX_LENGTH,
  });

  // Mobile image lightbox viewer
  const [activeGalleryImage, setActiveGalleryImage] = useState(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // Collapsible mobile sections
  const [expandedSection, setExpandedSection] = useState({
    hours: true,
    location: true,
    amenities: true,
    gallery: true,
  });

  const session = getSession();
  const [loginEmail, setLoginEmail] = useState(session?.user?.email || session?.email || "");
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState("request"); // 'request' | 'verify'
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [emailChangeError, setEmailChangeError] = useState("");
  const [emailChangeSuccess, setEmailChangeSuccess] = useState("");

  const handleSendEmailChangeOtp = async () => {
    try {
      setSendingEmailOtp(true);
      setEmailChangeError("");
      await httpClient.post("/auth/email/change/send-otp/", { email: newEmail.trim() });
      setEmailChangeStep("verify");
      toast({ title: "Verification code sent", description: `Check your inbox at ${newEmail.trim()}` });
    } catch (err) {
      console.error(err);
      setEmailChangeError(err.message || "Failed to send verification code");
      toast({ title: "Failed to send OTP", description: err.message, variant: "destructive" });
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleVerifyEmailChangeOtp = async () => {
    try {
      setVerifyingEmailOtp(true);
      setEmailChangeError("");
      const res = await httpClient.post("/auth/email/change/verify-otp/", {
        email: newEmail.trim(),
        otp: emailOtp.trim(),
      });
      const updatedEmail = res?.email || newEmail.trim();
      setLoginEmail(updatedEmail);
      const existing = getSession() || {};
      startSession({
        ...existing,
        email: updatedEmail,
        user: { ...(existing.user || {}), email: updatedEmail },
      });
      setEmailChangeSuccess("Login email successfully updated and verified!");
      toast({ title: "Email updated", description: `Your account login email is now ${updatedEmail}.` });
      setTimeout(() => {
        setShowEmailChange(false);
        setEmailChangeStep("request");
        setEmailChangeSuccess("");
      }, 2000);
    } catch (err) {
      console.error(err);
      setEmailChangeError(err.message || "Invalid verification code.");
      toast({ title: "Verification failed", description: err.message, variant: "destructive" });
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  const toggleSection = (sec) => {
    setExpandedSection((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const [form, setForm] = useState(() => ({
    name: "",
    owner_name: "",
    logo_url: "",
    address: "",
    city: "",
    latitude: "",
    longitude: "",
    phone: "",
    email: "",
    operating_hours: "",
    weekly_schedule: DEFAULT_WEEK_SCHEDULE,
    description: "",
    amenities: [],
    things_to_bring: [],
    gallery: [],
  }));

  const loadProfile = async () => {
    try {
      if (!profile) setLoading(true);
      const list = await client.entities.GymProfile.list("-created_date", 10);
      if (list.length > 0) {
        const item = list[0];
        setProfile(item);
        const vFlag = Boolean(item.is_verified ?? item.verified);
        setVerified(item.id, vFlag, false);
        if (item.registration_number) setVerified(item.registration_number, vFlag, false);
        if (item.code) setVerified(item.code, vFlag, false);
        setVerified(CRM_GYM_ID, vFlag, false);
        const galleryList = Array.isArray(item.gallery) && item.gallery.length > 0
          ? item.gallery
          : (Array.isArray(item.photos)
              ? item.photos.map(p => (typeof p === "string" ? p : p.url || p.src || "")).filter(Boolean)
              : (Array.isArray(item.images)
                  ? item.images.map(p => (typeof p === "string" ? p : p.url || p.src || "")).filter(Boolean)
                  : []));
        setForm({
          name: item.name || "",
          owner_name: item.owner_name || "",
          logo_url: item.logo_url || "",
          address: item.address || "",
          city: item.city || "",
          latitude: item.latitude ?? "",
          longitude: item.longitude ?? "",
          phone: item.phone || "",
          email: item.email || "",
          operating_hours: item.operating_hours || "",
          weekly_schedule: item.weekly_schedule || DEFAULT_WEEK_SCHEDULE,
          description: item.description || "",
          amenities:
            Array.isArray(item.amenities) && item.amenities.length > 0
              ? item.amenities
              : [
                  ...(Array.isArray(item.facilities) ? item.facilities : []),
                  ...(Array.isArray(item.services) ? item.services : []),
                ],
          things_to_bring: Array.isArray(item.things_to_bring) ? item.things_to_bring : [],
          gallery: galleryList,
        });
      }
    } catch (e) {
      console.error(e);
      toast({
        title: "Error loading profile",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    httpClient
      .get("/crm/amenities/")
      .then((res) => {
        const d = res?.data || res;
        if (d && (Array.isArray(d.facilities) || Array.isArray(d.services) || Array.isArray(d.things_to_bring))) {
          setCatalogOptions({
            facilities: Array.isArray(d.facilities) && d.facilities.length > 0 ? d.facilities : FACILITY_AMENITIES,
            services: Array.isArray(d.services) && d.services.length > 0 ? d.services : SERVICE_AMENITIES,
            things_to_bring: Array.isArray(d.things_to_bring) && d.things_to_bring.length > 0 ? d.things_to_bring : THINGS_TO_BRING_AMENITIES,
            max_length: Number(d.max_length) > 0 ? Number(d.max_length) : AMENITY_MAX_LENGTH,
          });
        }
      })
      .catch(() => {});

    const handleVerifiedChange = (e) => {
      const flag = e?.detail?.verified;
      if (typeof flag === "boolean") {
        setProfile((prev) => (prev ? { ...prev, is_verified: flag, verified: flag } : prev));
      }
    };

    const handleStorage = (e) => {
      if (e.key === "fitaval_verified_gyms") {
        const v = isVerified(CRM_GYM_ID);
        setProfile((prev) => (prev ? { ...prev, is_verified: v, verified: v } : prev));
      }
    };

    window.addEventListener("fitaval-verified-change", handleVerifiedChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("fitaval-verified-change", handleVerifiedChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const rawAmenities = Array.isArray(form.amenities) ? form.amenities : [];
      const facAmenities = rawAmenities.filter((a) => !isServiceAmenity(a));
      const svcAmenities = rawAmenities.filter(isServiceAmenity);
      const payload = {
        ...form,
        facilities: facAmenities,
        services: svcAmenities,
        things_to_bring: Array.isArray(form.things_to_bring) ? form.things_to_bring : [],
        operating_hours: formatWeeklyScheduleSummary(form.weekly_schedule),
      };

      let saved;
      if (profile?.id) {
        saved = await client.entities.GymProfile.update(profile.id, payload);
      } else {
        saved = await client.entities.GymProfile.create(payload);
      }
      const updatedGallery = (Array.isArray(saved?.gallery) && saved.gallery.length > 0)
        ? saved.gallery
        : (Array.isArray(saved?.photos)
            ? saved.photos.map(p => (typeof p === "string" ? p : p.url || p.src || "")).filter(Boolean)
            : form.gallery);

      const mergedProfile = {
        ...(profile || {}),
        ...(saved || {}),
        logo_url: saved?.logo_url ?? form.logo_url,
        gallery: updatedGallery,
      };

      setProfile(mergedProfile);
      setForm((prev) => ({
        ...prev,
        ...saved,
        logo_url: mergedProfile.logo_url,
        gallery: updatedGallery,
        amenities: saved?.amenities || prev.amenities || [],
      }));
      window.dispatchEvent(new CustomEvent("fitaval-profile-updated", { detail: mergedProfile }));
      setEditPanelOpen(false);

      toast({
        title: "Gym profile updated",
        description: "All details and schedules saved successfully.",
      });
    } catch (err) {
      toast({
        title: "Failed to update profile",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAmenity = (item, category = amenityEditCategory) => {
    if (category === "things_to_bring") {
      const current = Array.isArray(form.things_to_bring) ? form.things_to_bring : [];
      setForm({
        ...form,
        things_to_bring: current.includes(item)
          ? current.filter((a) => a !== item)
          : [...current, item],
      });
      return;
    }
    if (form.amenities.includes(item)) {
      setForm({ ...form, amenities: form.amenities.filter((a) => a !== item) });
    } else {
      setForm({ ...form, amenities: [...form.amenities, item] });
    }
  };

  const handleAddCustomAmenity = () => {
    const trimmed = amenityInput.trim();
    const maxLen = catalogOptions.max_length || AMENITY_MAX_LENGTH;
    if (!trimmed) return;
    if (trimmed.length > maxLen) {
      toast({
        title: "Character limit exceeded",
        description: `Please keep items within ${maxLen} characters.`,
        variant: "destructive",
      });
      return;
    }
    if (amenityEditCategory === "things_to_bring") {
      const current = Array.isArray(form.things_to_bring) ? form.things_to_bring : [];
      if (!current.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
        setForm({ ...form, things_to_bring: [...current, trimmed] });
        setAmenityInput("");
      }
      return;
    }
    if (!form.amenities.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      setForm({ ...form, amenities: [...form.amenities, trimmed] });
      setAmenityInput("");
    }
  };

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { file_url } = await client.integrations.Core.UploadPublicFile({ file });
      if (file_url) {
        setForm((prev) => ({ ...prev, logo_url: file_url }));
        setProfile((prev) => (prev ? { ...prev, logo_url: file_url } : { logo_url: file_url }));
        toast({ title: "Logo uploaded", description: "Save changes to finalize." });
      }
    } catch (err) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    }
  };

  const uploadGalleryImage = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files || files.length === 0) return;

    setUploadingGallery(true);
    try {
      const uploadPromises = files.map((file) =>
        client.integrations.Core.UploadPublicFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const newUrls = results.map((r) => r.file_url).filter(Boolean);

      setForm((prev) => ({
        ...prev,
        gallery: [...(prev.gallery || []), ...newUrls],
      }));
      setProfile((prev) => (prev ? {
        ...prev,
        gallery: [...(prev.gallery || []), ...newUrls],
      } : { gallery: newUrls }));

      toast({
        title: `${newUrls.length} ${newUrls.length === 1 ? "photo" : "photos"} added`,
        description: `Uploaded to gym gallery. Save profile to confirm changes.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Upload failed",
        description: err.message || "Failed to upload photos",
        variant: "destructive",
      });
    } finally {
      setUploadingGallery(false);
      if (e.target) e.target.value = "";
    }
  };

  if (loading && !profile) {
    return <PageSkeleton cards={0} rows={5} />;
  }

  const hasCoords = Boolean(profile?.latitude && profile?.longitude);
  const gymLat = profile?.latitude ?? "";
  const gymLng = profile?.longitude ?? "";
  const osmUrl = hasCoords ? `https://www.openstreetmap.org/?mlat=${gymLat}&mlon=${gymLng}#map=16/${gymLat}/${gymLng}` : null;
  const osmEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(Number(gymLng) - 0.008).toFixed(4)}%2C${(Number(gymLat) - 0.005).toFixed(4)}%2C${(Number(gymLng) + 0.008).toFixed(4)}%2C${(Number(gymLat) + 0.005).toFixed(4)}&layer=mapnik&marker=${gymLat}%2C${gymLng}`
    : "";

  return (
    <div className="space-y-4">
      {/* Mobile-First Header: ← Gym Profile     Edit */}
      <PageHeader
        title="Gym Profile"
        subtitle="Manage brand, hours, amenities & location"
        backTo="/settings"
        action={
          <Button
            onClick={() => {
              setActiveTab("basic");
              setEditPanelOpen(true);
            }}
            className="bg-primary text-primary-foreground rounded-2xl h-11 px-5 text-xs font-bold shadow-sm hover:bg-primary/90 touch-manipulation"
          >
            <Edit2 className="w-4 h-4 mr-1.5" />
            Edit
          </Button>
        }
      />

      {/* 1. Mobile Gym Hero Card */}
      <div className="rounded-3xl bg-card border border-border p-5 text-center flex flex-col items-center shadow-xs">
        <div className="w-16 h-16 min-w-[64px] max-w-[64px] h-[64px] rounded-2xl bg-muted border-2 border-border/70 flex items-center justify-center overflow-hidden mb-3 shadow-xs aspect-square shrink-0">
          {profile?.logo_url ? (
            <img
              src={getImageUrl(profile.logo_url)}
              alt="logo"
              className="w-full h-full object-cover shrink-0 block"
            />
          ) : (
            <Building2 className="w-8 h-8 text-primary" />
          )}
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-foreground inline-flex items-center justify-center gap-1.5">
          {profile?.name || "Gym Profile"}
          {verified && <VerifiedTick size={20} />}
        </h2>
        {verified && (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            Verified by Fitaval
          </span>
        )}
        <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>{profile?.city || "Not set"}</span>
        </p>
      </div>

      {/* 2. Contact Information Card */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-3 shadow-xs">
        <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
          Contact Information
        </p>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-start gap-2.5">
            <User className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold">Owner / Manager</p>
              <p className="font-semibold text-foreground mt-0.5">
                {profile?.owner_name || "Gym Owner"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold">Address</p>
              <p className="font-semibold text-foreground mt-0.5">
                {profile?.address || "Not set"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold">Phone</p>
              <p className="font-semibold text-foreground mt-0.5">
                {profile?.phone || "Not set"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold">Email</p>
              <p className="font-semibold text-foreground mt-0.5">
                {profile?.email || "Not set"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. About Description */}
      {profile?.description && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-1.5 shadow-xs">
          <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
            About
          </p>
          <p className="text-xs text-foreground/85 leading-relaxed whitespace-pre-line">
            {profile.description}
          </p>
        </div>
      )}

      {/* 4. Services & Amenities Section */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
                Services & Amenities
              </p>
              <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                {profile?.amenities?.length || 0} Total
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Available facilities, wellness perks & member service offerings
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab("amenities");
              setEditPanelOpen(true);
            }}
            className="text-xs font-bold text-primary hover:underline shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Filter chips: All / Services / Facilities / Things to Bring */}
        {(profile?.amenities?.length > 0 || profile?.things_to_bring?.length > 0) && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {[
              {
                id: "all",
                label: `All (${(profile?.amenities?.length || 0) + (profile?.things_to_bring?.length || 0)})`,
              },
              {
                id: "services",
                label: `Services (${(profile?.amenities || []).filter(isServiceAmenity).length})`,
              },
              {
                id: "facilities",
                label: `Facilities (${(profile?.amenities || []).filter((a) => !isServiceAmenity(a)).length})`,
              },
              {
                id: "things_to_bring",
                label: `Things to Bring (${profile?.things_to_bring?.length || 0})`,
              },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAmenityViewFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                  amenityViewFilter === f.id
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {(profile?.amenities?.length > 0 || profile?.things_to_bring?.length > 0) ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(amenityViewFilter === "things_to_bring" ? [] : (profile?.amenities || []))
              .filter((a) => {
                if (amenityViewFilter === "services") return isServiceAmenity(a);
                if (amenityViewFilter === "facilities") return !isServiceAmenity(a);
                return true;
              })
              .map((a) => {
                const isService = isServiceAmenity(a);
                return (
                  <span
                    key={`am-${a}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                      isService
                        ? "bg-primary/10 text-primary border-primary/30"
                        : "bg-accent/60 text-accent-foreground border-border/80"
                    }`}
                  >
                    {isService ? (
                      <Sparkles className="w-3 h-3 text-primary shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={3} />
                    )}
                    <span>{a}</span>
                    {isService && (
                      <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.2 rounded-full bg-primary/15 text-primary ml-0.5">
                        Service
                      </span>
                    )}
                  </span>
                );
              })}
            {(amenityViewFilter === "all" || amenityViewFilter === "things_to_bring") &&
              (profile?.things_to_bring || []).map((t) => (
                <span
                  key={`bring-${t}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 transition-all"
                >
                  <Backpack className="w-3 h-3 shrink-0" />
                  <span>{t}</span>
                  <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.2 rounded-full bg-emerald-500/15 ml-0.5">
                    Bring
                  </span>
                </span>
              ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">No amenities or services configured.</p>
        )}
      </div>

      {/* 5. Mobile Operating Hours Card */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
              Operating Hours
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab("hours");
              setEditPanelOpen(true);
            }}
            className="text-xs font-bold text-primary hover:underline"
          >
            Edit Hours
          </button>
        </div>

        <div className="divide-y divide-border/60 text-xs">
          {[
            { day: "Monday", data: profile?.weekly_schedule?.monday },
            { day: "Tuesday", data: profile?.weekly_schedule?.tuesday },
            { day: "Wednesday", data: profile?.weekly_schedule?.wednesday },
            { day: "Thursday", data: profile?.weekly_schedule?.thursday },
            { day: "Friday", data: profile?.weekly_schedule?.friday },
            { day: "Saturday", data: profile?.weekly_schedule?.saturday },
            { day: "Sunday", data: profile?.weekly_schedule?.sunday },
          ].map(({ day, data }) => (
            <div key={day} className="py-2 flex items-center justify-between">
              <span className="font-semibold text-foreground">{day}</span>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-mono ${
                    data?.enabled ? "text-foreground font-semibold" : "text-muted-foreground"
                  }`}
                >
                  {data?.enabled ? `${data.open || "5:30 AM"} – ${data.close || "10:30 PM"}` : "Closed"}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    data?.enabled ? "bg-emerald-500" : "bg-muted-foreground/30"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Gym Location Mobile Card */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-primary" />
            <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
              Gym Location
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab("location");
              setEditPanelOpen(true);
            }}
            className="text-xs font-bold text-primary hover:underline"
          >
            Change Location
          </button>
        </div>

        <p className="text-xs font-semibold text-foreground">
          {profile?.address || "Location not set"}
        </p>

        {/* OpenStreetMap Live Embed */}
        {hasCoords ? (
          <div className="relative w-full h-52 rounded-2xl overflow-hidden border border-border bg-slate-100 shadow-inner">
            <iframe
              key={`${gymLat}-${gymLng}`}
              title="OpenStreetMap Gym Location"
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              marginHeight="0"
              marginWidth="0"
              src={osmEmbedUrl}
              className="w-full h-full border-0 rounded-2xl"
            />

            <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-card/95 backdrop-blur-md px-2.5 py-1 rounded-lg border border-border text-[10px] text-foreground font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>OpenStreetMap</span>
            </div>

            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-2 right-2 z-10 flex items-center gap-1 bg-card/95 hover:bg-card text-[11px] font-bold text-primary px-3 py-1.5 rounded-xl border border-border shadow-xs transition-colors"
            >
              <span>Open in OpenStreetMap</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-dashed border-border bg-muted/30">
            <MapPin className="w-8 h-8 text-muted-foreground/50 mb-2" />
            <p className="text-xs font-semibold text-foreground">Location not configured</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Click &quot;Change Location&quot; to set your address and map coordinates.</p>
          </div>
        )}
      </div>

      {/* 7. Mobile Responsive 2x2 Photo Gallery */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
            Photo Gallery
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab("gallery");
              setEditPanelOpen(true);
            }}
            className="text-xs font-bold text-primary hover:underline"
          >
            Manage Photos
          </button>
        </div>

        {profile?.gallery?.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {profile.gallery.map((url, i) => {
              const src = typeof url === "string" ? url : (url?.url || url?.src || "");
              return (
                <div
                  key={i}
                  onClick={() => setActiveGalleryImage(src)}
                  className="aspect-square rounded-xl overflow-hidden bg-muted border border-border/70 cursor-pointer active:scale-95 transition-transform"
                >
                  <img
                    src={getImageUrl(src)}
                    alt="gym visual"
                    className="w-full h-full object-cover"
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6 border-2 border-dashed border-border rounded-xl">
            <Camera className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">No photos uploaded yet</p>
          </div>
        )}
      </div>

      {/* Image Lightbox Viewer on Tap */}
      {activeGalleryImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setActiveGalleryImage(null)}
        >
          <button
            type="button"
            onClick={() => setActiveGalleryImage(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center font-bold"
          >
            ✕
          </button>
          <img
            src={getImageUrl(activeGalleryImage)}
            alt=""
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Mobile-Friendly Full Screen Edit Profile Panel */}
      <MobileFullFormPanel
        open={editPanelOpen}
        onClose={() => setEditPanelOpen(false)}
        title="Edit Gym Profile"
        subtitle="Manage brand, hours, amenities & location"
        submitLabel="Save Profile"
        onSubmit={handleSaveProfile}
        isSubmitting={saving}
      >
        <div className="space-y-4">
          {/* Scrollable Navigation Chips for Edit Sections */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {[
              { key: "basic", label: "Basic Info" },
              { key: "hours", label: "Operating Hours" },
              { key: "location", label: "Gym Location" },
              { key: "amenities", label: "Services & Amenities" },
              { key: "gallery", label: "Photo Gallery" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  activeTab === tab.key
                    ? "bg-primary text-primary-foreground font-bold shadow-xs"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 1. Basic Information */}
          {activeTab === "basic" && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center overflow-hidden shrink-0">
                  {form.logo_url ? (
                    <img
                      src={getImageUrl(form.logo_url)}
                      alt="logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <Label htmlFor="gym-logo-upload" className="text-xs font-semibold">Gym Logo</Label>
                  <label className="cursor-pointer block mt-1">
                    <input type="file" id="gym-logo-upload" name="logo" accept="image/*" onChange={uploadLogo} className="hidden" />
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold">
                      <Camera className="w-3.5 h-3.5" />
                      Upload Logo
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <Label htmlFor="gym-profile-gym-name" className="text-xs font-semibold">Gym Name *</Label>
                <Input id="gym-profile-gym-name" name="name"
                  autoComplete="organization"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
                />
              </div>

              <div>
                <Label htmlFor="gym-profile-owner-name" className="text-xs font-semibold">Owner / Manager Name</Label>
                <Input id="gym-profile-owner-name" name="owner_name"
                  autoComplete="name"
                  placeholder="e.g. John Martinez"
                  value={form.owner_name || ""}
                  onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                  className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
                />
              </div>

              <div>
                <Label htmlFor="gym-profile-phone-number" className="text-xs font-semibold">Gym Contact Phone *</Label>
                <div className="mt-1 flex rounded-xl border border-input bg-background overflow-hidden focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                  <span className="inline-flex items-center px-3.5 bg-muted text-muted-foreground text-xs font-bold border-r border-border select-none">
                    +91
                  </span>
                  <input
                    id="gym-profile-phone-number"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel"
                    placeholder="9876543210"
                    value={(form.phone || "").replace(/^\+91/, "").replace(/\D/g, "").slice(0, 10)}
                    onChange={(e) => {
                      const val = e.target.value.replace(/^\+91/, "").replace(/\D/g, "").slice(0, 10);
                      setForm({ ...form, phone: val ? `+91${val}` : "" });
                    }}
                    required
                    className="flex-1 h-11 px-3 bg-transparent text-xs sm:text-sm outline-none"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Public phone number displayed to members for inquiries and WhatsApp calls.
                </p>
              </div>

              <div>
                <Label htmlFor="gym-profile-email-address" className="text-xs font-semibold">Gym Public Contact Email *</Label>
                <Input
                  id="gym-profile-email-address"
                  name="email"
                  autoComplete="email"
                  type="email"
                  placeholder="contact@yourgym.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Public contact email for member inquiries and reception.
                </p>
              </div>

              {/* Account Login Email & Verification Section */}
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs font-semibold text-foreground">Login / Account Email</Label>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" /> Verified
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                      {loginEmail || "owner@fitaval.com"}
                    </p>
                  </div>
                  {!showEmailChange && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowEmailChange(true)}
                      className="rounded-xl text-xs h-8"
                    >
                      Change Login Email
                    </Button>
                  )}
                </div>

                {showEmailChange && (
                  <div className="p-3 rounded-xl bg-card border border-border space-y-3 mt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-foreground">Change Account Login Email</p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowEmailChange(false);
                          setEmailChangeStep("request");
                          setEmailChangeError("");
                          setNewEmail("");
                          setEmailOtp("");
                        }}
                        className="text-muted-foreground hover:text-foreground text-xs"
                      >
                        Cancel
                      </button>
                    </div>

                    {emailChangeError && (
                      <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs font-medium border border-destructive/20">
                        {emailChangeError}
                      </div>
                    )}

                    {emailChangeSuccess && (
                      <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-medium border border-emerald-500/20">
                        {emailChangeSuccess}
                      </div>
                    )}

                    {emailChangeStep === "request" ? (
                      <div className="space-y-2">
                        <Label htmlFor="crm-new-email" className="text-xs font-medium">New Email Address</Label>
                        <Input
                          id="crm-new-email"
                          type="email"
                          placeholder="newemail@yourgym.com"
                          value={newEmail}
                          onChange={(e) => {
                            setNewEmail(e.target.value);
                            setEmailChangeError("");
                          }}
                          className="h-10 text-xs"
                        />
                        <Button
                          type="button"
                          disabled={sendingEmailOtp || !newEmail.trim()}
                          onClick={handleSendEmailChangeOtp}
                          className="w-full text-xs font-bold h-9 mt-1"
                        >
                          {sendingEmailOtp ? "Sending OTP..." : "Send Verification Code"}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                          Enter the 6-digit verification code sent to <span className="font-semibold text-foreground">{newEmail}</span>
                        </p>
                        <Input
                          type="text"
                          maxLength={6}
                          inputMode="numeric"
                          placeholder="6-digit OTP"
                          value={emailOtp}
                          onChange={(e) => {
                            setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                            setEmailChangeError("");
                          }}
                          className="h-10 text-xs font-mono tracking-widest text-center text-sm font-bold"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            disabled={verifyingEmailOtp || emailOtp.length < 6}
                            onClick={handleVerifyEmailChangeOtp}
                            className="flex-1 text-xs font-bold h-9"
                          >
                            {verifyingEmailOtp ? "Verifying..." : "Verify & Update Email"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={sendingEmailOtp}
                            onClick={handleSendEmailChangeOtp}
                            className="text-xs h-9 px-3"
                          >
                            Resend
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="gym-profile-about-description" className="text-xs font-semibold">About / Description</Label>
                <Textarea id="gym-profile-about-description" name="description"
                  autoComplete="off"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          {/* 2. Operating Hours Manager */}
          {activeTab === "hours" && (
            <div className="space-y-3">
              <OperatingHoursManager
                value={form.weekly_schedule}
                onChange={(sched) => setForm((prev) => ({ ...prev, weekly_schedule: sched }))}
              />
            </div>
          )}

          {/* 3. Gym Location Manager */}
          {activeTab === "location" && (
            <div className="space-y-3">
              <GymLocationPicker
                address={form.address}
                city={form.city}
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(loc) => {
                  setForm((prev) => ({
                    ...prev,
                    address: loc.address,
                    city: loc.city,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  }));
                }}
              />
            </div>
          )}

          {/* 4. Amenities, Services & Things to Bring */}
          {activeTab === "amenities" && (
            <div className="space-y-4">
              {/* Category selector */}
              <div>
                <span className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Select Category:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAmenityEditCategory("services")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      amenityEditCategory === "services"
                        ? "bg-primary/10 border-primary text-primary font-bold shadow-xs"
                        : "bg-card border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Services</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-normal mt-0.5">
                      Coaching & classes
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAmenityEditCategory("facilities")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      amenityEditCategory === "facilities"
                        ? "bg-primary/10 border-primary text-primary font-bold shadow-xs"
                        : "bg-card border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Facilities</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-normal mt-0.5">
                      Floor & infra
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAmenityEditCategory("things_to_bring")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      amenityEditCategory === "things_to_bring"
                        ? "bg-primary/10 border-primary text-primary font-bold shadow-xs"
                        : "bg-card border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Backpack className="w-3.5 h-3.5 shrink-0" />
                      <span>To Bring</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-normal mt-0.5">
                      Member essentials
                    </p>
                  </button>
                </div>
              </div>

              {/* Quick toggle chips based on selected category */}
              <div>
                <span className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Tap to toggle{" "}
                  {amenityEditCategory === "services"
                    ? "service"
                    : amenityEditCategory === "facilities"
                      ? "facility"
                      : "things to bring"}{" "}
                  options:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(amenityEditCategory === "services"
                    ? catalogOptions.services
                    : amenityEditCategory === "facilities"
                      ? catalogOptions.facilities
                      : catalogOptions.things_to_bring
                  ).map((item) => {
                    const isSelected =
                      amenityEditCategory === "things_to_bring"
                        ? (form.things_to_bring || []).includes(item)
                        : form.amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleToggleAmenity(item, amenityEditCategory)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-card text-muted-foreground border-border hover:bg-muted"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Custom Item with character limit */}
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <Label htmlFor="gym-profile-add-custom-amenity-or-service" className="text-xs font-semibold">
                    Add Custom{" "}
                    {amenityEditCategory === "services"
                      ? "Service"
                      : amenityEditCategory === "facilities"
                        ? "Facility"
                        : "Item to Bring"}
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    {amenityInput.length}/{catalogOptions.max_length || AMENITY_MAX_LENGTH}
                  </span>
                </div>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="gym-profile-add-custom-amenity-or-service"
                    name="amenityInput"
                    autoComplete="off"
                    maxLength={catalogOptions.max_length || AMENITY_MAX_LENGTH}
                    value={amenityInput}
                    onChange={(e) => setAmenityInput(e.target.value)}
                    placeholder={
                      amenityEditCategory === "things_to_bring"
                        ? "e.g. Gym Gloves"
                        : amenityEditCategory === "facilities"
                          ? "e.g. Turf Zone"
                          : "e.g. Cryotherapy"
                    }
                    className="rounded-xl h-11 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomAmenity();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={handleAddCustomAmenity}
                    className="bg-primary text-white rounded-xl px-4 text-xs font-bold h-11"
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Selected Items List */}
              {(form.amenities.length > 0 || (form.things_to_bring || []).length > 0) && (
                <div className="pt-2 border-t border-border">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-xs font-bold text-foreground">
                      Selected ({form.amenities.length + (form.things_to_bring || []).length}):
                    </p>
                    <span className="text-[11px] text-muted-foreground">
                      {form.amenities.filter(isServiceAmenity).length} Services ·{" "}
                      {form.amenities.filter((a) => !isServiceAmenity(a)).length} Facilities ·{" "}
                      {(form.things_to_bring || []).length} Bring
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {form.amenities.map((a) => {
                      const isService = isServiceAmenity(a);
                      return (
                        <span
                          key={`sel-am-${a}`}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${
                            isService
                              ? "bg-primary/10 text-primary border-primary/30"
                              : "bg-accent text-accent-foreground border-primary/20"
                          }`}
                        >
                          {isService && <Sparkles className="w-3 h-3 text-primary mr-0.5" />}
                          {a}
                          <button
                            type="button"
                            onClick={() => handleToggleAmenity(a, "services")}
                            className="text-muted-foreground hover:text-red-600 ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                    {(form.things_to_bring || []).map((t) => (
                      <span
                        key={`sel-bring-${t}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      >
                        <Backpack className="w-3 h-3 mr-0.5" />
                        {t}
                        <button
                          type="button"
                          onClick={() => handleToggleAmenity(t, "things_to_bring")}
                          className="text-muted-foreground hover:text-red-600 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. Photo Gallery */}
          {activeTab === "gallery" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="gym-gallery-upload" className="text-xs font-semibold">Upload Gym Photos</Label>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {form.gallery.length} photos in gallery
                </span>
              </div>
              <label className={`block ${uploadingGallery ? "pointer-events-none opacity-70" : "cursor-pointer"}`}>
                <input
                  type="file"
                  id="gym-gallery-upload"
                  name="gallery"
                  accept="image/*"
                  multiple
                  disabled={uploadingGallery}
                  onChange={uploadGalleryImage}
                  className="hidden"
                />
                <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center hover:bg-muted/40 transition-colors">
                  {uploadingGallery ? (
                    <div className="flex flex-col items-center justify-center py-1">
                      <div className="w-8 h-8 border-3 border-primary/20 border-t-primary rounded-full animate-spin mb-2" />
                      <p className="text-xs font-bold text-foreground">Uploading photos...</p>
                      <p className="text-[10px] text-muted-foreground">Adding selected images to gallery</p>
                    </div>
                  ) : (
                    <>
                      <Camera className="w-8 h-8 text-primary mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-foreground">Tap to select photos</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Select multiple gym images at once (JPEG, PNG, WebP)
                      </p>
                    </>
                  )}
                </div>
              </label>

              {form.gallery.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                  {form.gallery.map((url, i) => {
                    const src = typeof url === "string" ? url : (url?.url || url?.src || "");
                    return (
                      <div
                        key={i}
                        className="relative aspect-square rounded-xl overflow-hidden border border-border shadow-xs"
                      >
                        <img
                          src={getImageUrl(src)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = form.gallery.filter((_, idx) => idx !== i);
                            setForm((prev) => ({ ...prev, gallery: filtered }));
                            setProfile((prev) => (prev ? { ...prev, gallery: filtered } : prev));
                          }}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow-sm"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </MobileFullFormPanel>
    </div>
  );
}