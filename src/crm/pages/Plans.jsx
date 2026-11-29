import React, { useEffect, useState, useMemo, useRef } from "react";
import { client } from "@/api/client";
import { useSessionQuery } from "../../shared/cache/useSessionQuery";
import { useToast } from "@/components/ui/use-toast";
import {
  Tag,
  Plus,
  IndianRupee,
  Check,
  Edit2,
  Users,
  X,
} from "lucide-react";
import {
  EmptyState,
  PageHeader,
  MobileBottomSheet,
  MobileFullFormPanel,
} from "@/components/ui-shared";
import {
  RecordMoreButton,
  clickableCardProps,
  ActionSheetItem,
  DetailPanel,
  DetailSection,
  DetailRow,
  InfoTile,
} from "@/components/record-ui";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DURATION_UNITS, POPULAR_PLAN_BENEFITS } from "@/data";

/**
 * Safely parse plan benefits from JSON string, array, or newline-delimited text.
 * Each benefit is normalized to { title: string, description: string }.
 */
export function parseBenefits(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((b) =>
      typeof b === "string"
        ? { title: b, description: "" }
        : { title: b?.title || "", description: b?.description || "" }
    );
  }
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((b) =>
          typeof b === "string"
            ? { title: b, description: "" }
            : { title: b?.title || "", description: b?.description || "" }
        );
      }
    } catch {
      return raw
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const dashIdx = line.indexOf(" - ");
          if (dashIdx !== -1) {
            return {
              title: line.substring(0, dashIdx).trim(),
              description: line.substring(dashIdx + 3).trim(),
            };
          }
          const colonIdx = line.indexOf(": ");
          if (colonIdx !== -1) {
            return {
              title: line.substring(0, colonIdx).trim(),
              description: line.substring(colonIdx + 2).trim(),
            };
          }
          return { title: line, description: "" };
        });
    }
  }
  return [];
}

/**
 * Tactile Toggle Switch component matching visual reference:
 * - Green recessed track with green-ringed knob when ON (Active)
 * - Grey recessed track with grey-ringed knob when OFF (Inactive)
 * - Knob protrudes vertically above and below track with soft shadow
 */
export function PlanStatusRadioToggle({
  active = true,
  onChange,
  disabled = false,
  size = "sm",
}) {
  const isLarge = size === "md";

  const trackWidth = isLarge ? "w-[60px]" : "w-[52px]";
  const trackHeight = isLarge ? "h-[28px]" : "h-[24px]";
  const knobSize = isLarge ? "w-[36px] h-[36px]" : "w-[30px] h-[30px]";
  const knobBorder = isLarge ? "border-[3.5px]" : "border-[3px]";
  const knobTranslate = isLarge ? "translate-x-[28px]" : "translate-x-[24px]";

  const handleToggle = (e) => {
    e.stopPropagation();
    if (!disabled && onChange) {
      onChange(!active);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled && onChange) {
        onChange(!active);
      }
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={active ? "Plan active (ON)" : "Plan inactive (OFF)"}
      disabled={disabled}
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      title={active ? "Active: Click to turn OFF" : "Inactive: Click to turn ON"}
      className={`relative inline-flex items-center shrink-0 cursor-pointer select-none p-0 bg-transparent border-0 outline-hidden focus-visible:ring-2 focus-visible:ring-primary/60 rounded-full transition-opacity touch-manipulation ${
        disabled ? "opacity-60 pointer-events-none cursor-not-allowed" : ""
      }`}
    >
      {/* Recessed Pill Track */}
      <span
        className={`block rounded-full transition-colors duration-200 ease-in-out ${trackWidth} ${trackHeight} ${
          active
            ? "bg-[#38b54a] dark:bg-emerald-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.32)]"
            : "bg-[#d8dcdf] dark:bg-slate-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]"
        }`}
      />

      {/* Tactile Circular Knob with colored ring matching image */}
      <span
        aria-hidden="true"
        className={`absolute left-[-2px] top-1/2 -translate-y-1/2 rounded-full bg-[#e3e6e8] dark:bg-slate-200 shadow-[0_2px_5px_rgba(0,0,0,0.25)] transition-all duration-200 ease-in-out ${knobSize} ${knobBorder} ${
          active
            ? `${knobTranslate} border-[#38b54a] dark:border-emerald-500`
            : "translate-x-0 border-[#9ba1a6] dark:border-slate-400"
        }`}
      />
    </button>
  );
}

export default function Plans() {
  const { toast } = useToast();
  const {
    data: rawPlans,
    setData: setPlans,
    isLoading: plansLoading,
    error: plansError,
    refetch: refetchPlans,
  } = useSessionQuery(
    "crm:entity:plans:list:-created_date:100",
    () => client.entities.MembershipPlan.list("-created_date", 100),
    { initialData: [] }
  );
  const {
    data: rawMembers,
    refetch: refetchMembers,
  } = useSessionQuery(
    "crm:entity:members:list:-created_date:500",
    () => client.entities.Member.list("-created_date", 500),
    { initialData: [] }
  );
  const plans = useMemo(() => (Array.isArray(rawPlans) ? rawPlans : []), [rawPlans]);
  const members = useMemo(() => (Array.isArray(rawMembers) ? rawMembers : []), [rawMembers]);
  const loading = plansLoading && plans.length === 0;
  const [filterStatus, setFilterStatus] = useState("all"); // 'all' | 'on' | 'off'

  // Mobile Bottom Action Sheet for "⋮"
  const [actionSheetPlan, setActionSheetPlan] = useState(null);

  // Full Screen Mobile Panels
  const [formPanelOpen, setFormPanelOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [viewPanelOpen, setViewPanelOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [benefitTitle, setBenefitTitle] = useState("");
  const [benefitDesc, setBenefitDesc] = useState("");

  const initialForm = {
    id: null,
    name: "",
    price: "",
    original_price: "",
    discount_percent: 0,
    badge_text: "",
    duration_value: "30",
    duration_unit: "Days",
    duration_days: 30,
    benefitsList: [],
    is_active: true,
  };
  const [form, setForm] = useState(initialForm);

  const fetchData = async () => {
    await Promise.all([refetchPlans(), refetchMembers()]);
  };

  useEffect(() => {
    if (plansError && plans.length === 0) {
      toast({
        title: "Failed to load plans",
        description: plansError.message,
        variant: "destructive",
      });
    }
  }, [plansError, plans.length, toast]);

  const memberCountByPlan = useMemo(() => {
    const counts = {};
    members.forEach((m) => {
      if (m.plan_id) {
        counts[m.plan_id] = (counts[m.plan_id] || 0) + 1;
      }
    });
    return counts;
  }, [members]);

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (filterStatus === "on") return p.is_active;
      if (filterStatus === "off") return !p.is_active;
      return true;
    });
  }, [plans, filterStatus]);

  const calculateDays = (value, unit) => {
    const val = parseInt(value, 10) || 1;
    switch (unit) {
      case "Weeks":
        return val * 7;
      case "Months":
        return val * 30;
      case "Years":
        return val * 365;
      case "Days":
      default:
        return val;
    }
  };

  const openAddForm = () => {
    setForm({
      ...initialForm,
      benefitsList: [
        {
          title: "Unlimited Gym Access",
          description: "Full daily access to cardio and strength training equipment",
        },
        {
          title: "Locker & Shower Facilities",
          description: "Complimentary day locker and clean shower room access",
        },
        {
          title: "Free Body Assessment",
          description: "1 initial body composition and fitness assessment with trainer",
        },
      ],
    });
    setBenefitTitle("");
    setBenefitDesc("");
    setIsEditMode(false);
    setFormPanelOpen(true);
  };

  const openEditForm = (plan) => {
    const list = parseBenefits(plan.benefits);

    setForm({
      id: plan.id,
      name: plan.name || "",
      price: plan.price?.toString() || "",
      original_price: plan.original_price ? plan.original_price.toString() : "",
      discount_percent: plan.discount_percent || 0,
      badge_text: plan.badge_text || (plan.is_recommended ? "Recommended" : ""),
      duration_value: plan.duration_value?.toString() || plan.duration_days?.toString() || "30",
      duration_unit: plan.duration_unit || "Days",
      duration_days: plan.duration_days || 30,
      benefitsList: list,
      is_active: Boolean(plan.is_active ?? (plan.status === "active")),
    });
    setBenefitTitle("");
    setBenefitDesc("");
    setIsEditMode(true);
    setActionSheetPlan(null);
    setFormPanelOpen(true);
    if (viewPanelOpen) setViewPanelOpen(false);
  };

  const openViewProfile = (plan) => {
    setSelectedPlan(plan);
    setActionSheetPlan(null);
    setViewPanelOpen(true);
  };

  const handleAddBenefit = () => {
    const trimmedTitle = benefitTitle.trim();
    const trimmedDesc = benefitDesc.trim();
    if (!trimmedTitle) return;

    setForm((prev) => ({
      ...prev,
      benefitsList: [
        ...prev.benefitsList,
        { title: trimmedTitle, description: trimmedDesc },
      ],
    }));
    setBenefitTitle("");
    setBenefitDesc("");
  };

  const handleRemoveBenefit = (index) => {
    setForm((prev) => ({
      ...prev,
      benefitsList: prev.benefitsList.filter((_, i) => i !== index),
    }));
  };

  const handleSavePlan = async (e) => {
    if (e) e.preventDefault();
    if (savingRef.current) return;
    const trimmedName = form.name.trim();
    if (!trimmedName || !form.price) {
      toast({
        title: "Validation error",
        description: "Plan name and price are required.",
        variant: "destructive",
      });
      return;
    }
    if (trimmedName.length > 150) {
      toast({
        title: "Validation error",
        description: "Plan name must be 150 characters or fewer.",
        variant: "destructive",
      });
      return;
    }

    const parsedDurationVal = parseInt(form.duration_value, 10);
    if (!Number.isFinite(parsedDurationVal) || parsedDurationVal < 1) {
      toast({
        title: "Validation error",
        description: "Duration must be at least 1.",
        variant: "destructive",
      });
      return;
    }

    const parsedPrice = parseFloat(form.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      toast({
        title: "Validation error",
        description: "Price must be 0 or greater.",
        variant: "destructive",
      });
      return;
    }

    if (form.original_price !== "" && form.original_price !== null && form.original_price !== undefined) {
      const parsedOrig = parseFloat(form.original_price);
      if (!Number.isFinite(parsedOrig) || parsedOrig < 0) {
        toast({
          title: "Validation error",
          description: "Original price must be 0 or greater.",
          variant: "destructive",
        });
        return;
      }
    }

    const duplicatePlan = plans.find(
      (p) =>
        (p.name || "").trim().toLowerCase() === trimmedName.toLowerCase() &&
        (!isEditMode || p.id !== form.id)
    );
    if (duplicatePlan) {
      toast({
        title: "Plan name already exists",
        description: `A plan named "${duplicatePlan.name}" already exists (${duplicatePlan.is_active ? "ON" : "OFF"}). Please use a different name or edit the existing plan.`,
        variant: "destructive",
      });
      return;
    }

    const trimmedBadge = (form.badge_text || "").trim();
    if (trimmedBadge.length > 50) {
      toast({
        title: "Validation error",
        description: "Plan badge / highlight tag must be 50 characters or fewer.",
        variant: "destructive",
      });
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const durationDays = calculateDays(form.duration_value, form.duration_unit);
      const combinedBenefits = JSON.stringify(form.benefitsList);
      const priceNum = Number((parseFloat(form.price) || 0).toFixed(2));
      const origPriceNum = form.original_price
        ? Number((parseFloat(form.original_price) || 0).toFixed(2))
        : null;
      const discountPct = (origPriceNum && origPriceNum > priceNum)
        ? Math.round(((origPriceNum - priceNum) / origPriceNum) * 100)
        : 0;

      const payload = {
        name: trimmedName,
        price: priceNum,
        original_price: origPriceNum,
        discount_percent: discountPct,
        badge_text: trimmedBadge,
        duration_value: parseInt(form.duration_value, 10) || 1,
        duration_unit: form.duration_unit,
        duration_days: durationDays,
        benefits: combinedBenefits,
        is_active: Boolean(form.is_active),
        status: form.is_active ? "active" : "archived",
        updated_date: format(new Date(), "yyyy-MM-dd"),
      };

      if (isEditMode && form.id) {
        const updated = await client.entities.MembershipPlan.update(form.id, payload);
        setPlans((prev) => (Array.isArray(prev) ? prev : []).map((p) => (p.id === form.id ? updated : p)));
        if (selectedPlan?.id === form.id) setSelectedPlan(updated);
        toast({
          title: "Plan updated",
          description: `${updated.name} updated successfully.`,
        });
      } else {
        const created = await client.entities.MembershipPlan.create(payload);
        setPlans((prev) => [created, ...(Array.isArray(prev) ? prev : [])]);
        toast({
          title: "Plan created",
          description: `${created.name} is now available.`,
        });
      }

      refetchPlans();
      setFormPanelOpen(false);
    } catch (err) {
      toast({ title: "Failed to save plan", description: err.message, variant: "destructive" });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handlePlanStatusChange = async (plan, newStatus) => {
    if (Boolean(plan.is_active) === Boolean(newStatus)) return;
    const previousStatus = plan.is_active;

    // Optimistically update local list and selected plan
    setPlans((prev) =>
      prev.map((p) => (p.id === plan.id ? { ...p, is_active: newStatus } : p))
    );
    if (selectedPlan?.id === plan.id) {
      setSelectedPlan((prev) => (prev ? { ...prev, is_active: newStatus } : null));
    }

    try {
      const updated = await client.entities.MembershipPlan.update(plan.id, {
        is_active: newStatus,
        status: newStatus ? "active" : "archived",
      });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
      if (selectedPlan?.id === plan.id) setSelectedPlan(updated);
      toast({
        title: newStatus ? "Plan Toggled ON" : "Plan Toggled OFF",
        description: `${plan.name} is now ${newStatus ? "Active (ON)" : "Inactive (OFF)"}.`,
      });
    } catch (err) {
      // Rollback on error
      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, is_active: previousStatus } : p))
      );
      if (selectedPlan?.id === plan.id) {
        setSelectedPlan((prev) => (prev ? { ...prev, is_active: previousStatus } : null));
      }
      toast({
        title: "Status update failed",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  if (loading && plans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-3" />
        <p className="text-xs text-muted-foreground font-medium">Loading Plans...</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Mobile-First Header: ← Membership Plans     + */}
      <PageHeader
        title="Membership Plans"
        subtitle={`${plans.length} total plans`}
        backTo="/settings"
        action={
          <button
            type="button"
            onClick={openAddForm}
            className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm hover:bg-primary/90 transition-all active:scale-95 touch-manipulation"
            aria-label="Add Plan"
          >
            <Plus className="w-5 h-5" strokeWidth={2.6} />
          </button>
        }
      />

      {/* Quick Status Filter Tabs: [All] [● ON] [○ OFF] */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {[
          { key: "all", label: `All (${plans.length})` },
          { key: "on", label: `● ON (${plans.filter((p) => p.is_active).length})` },
          { key: "off", label: `○ OFF (${plans.filter((p) => !p.is_active).length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border ${
              filterStatus === tab.key
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "bg-card text-muted-foreground border-border hover:bg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Full-Width Mobile Plan Cards Stack */}
      {filteredPlans.length === 0 ? (
        <EmptyState
          icon={Tag}
          title={plans.length === 0 ? "No membership plans yet" : `No ${filterStatus.toUpperCase()} plans found`}
          description={
            plans.length === 0
              ? "Create membership tiers with custom pricing, durations, and included benefits."
              : `There are currently no plans in the ${filterStatus.toUpperCase()} status.`
          }
          action={
            plans.length === 0 ? (
              <Button onClick={openAddForm} className="bg-primary text-white rounded-xl h-11 px-5 text-xs font-bold">
                <Plus className="w-4 h-4 mr-1.5" />
                Create Plan
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => setFilterStatus("all")}
                className="rounded-xl h-10 px-4 text-xs font-semibold"
              >
                Show All Plans
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredPlans.map((p) => {
            const memberCount = memberCountByPlan[p.id] || 0;
            const benefitsList = parseBenefits(p.benefits);

            return (
              <div
                key={p.id}
                {...clickableCardProps(() => openViewProfile(p))}
                className="w-full rounded-2xl bg-card border border-border p-4 shadow-xs flex flex-col gap-3 transition-all cursor-pointer hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                {/* 1. Top row: Name + Radio Toggle Left (OFF) / Right (ON) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        p.is_active ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/30"
                      }`}
                    />
                    <h3 className="font-bold text-base text-foreground truncate">
                      {p.name}
                    </h3>
                    {(p.badge_text || (p.is_recommended ? "Recommended" : "")) && (() => {
                      const badge = p.badge_text || "Recommended";
                      const isGreen = badge.toLowerCase() === "recommended" || badge.toLowerCase() === "basic plan";
                      return (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isGreen
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                            : "bg-muted text-muted-foreground border border-border"
                        }`}>
                          {badge}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Radio button toggle: Left (OFF) and Right (ON) */}
                  <div className="flex items-center gap-3 shrink-0">
                    <PlanStatusRadioToggle
                      active={Boolean(p.is_active)}
                      onChange={(newVal) => handlePlanStatusChange(p, newVal)}
                    />
                    <RecordMoreButton onClick={() => setActionSheetPlan(p)} />
                  </div>
                </div>

                {/* 2. Price and Duration */}
                <div className="flex items-baseline justify-between pt-1 border-t border-border/60">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-black text-foreground">
                      ₹{(p.price || 0).toLocaleString("en-IN")}
                    </span>
                    {p.original_price && Number(p.original_price) > Number(p.price) && (
                      <span className="text-xs sm:text-sm text-muted-foreground line-through font-medium">
                        ₹{Number(p.original_price).toLocaleString("en-IN")}
                      </span>
                    )}
                    {p.original_price && Number(p.original_price) > Number(p.price) && (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                        {Math.round(((Number(p.original_price) - Number(p.price)) / Number(p.original_price)) * 100)}% OFF
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground font-medium">
                      {p.duration_days === 1 ? "/ day" : (p.duration_days % 30 === 0 ? "/ month" : `/ ${p.duration_days} days`)}
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                    {memberCount} active {memberCount === 1 ? "member" : "members"}
                  </span>
                </div>

                {/* 3. Included Benefits List */}
                {benefitsList.length > 0 && (
                  <div className="space-y-1.5 pt-1 text-xs text-foreground/85">
                    {benefitsList.slice(0, 3).map((b, i) => (
                      <div key={i} className="flex items-start gap-1.5 min-w-0">
                        <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <div className="min-w-0 truncate">
                          <span className="font-medium text-foreground truncate">{b.title}</span>
                          {b.description && (
                            <span className="text-[11px] text-muted-foreground ml-1.5 truncate hidden sm:inline">
                              • {b.description}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {benefitsList.length > 3 && (
                      <p className="text-[11px] text-primary font-bold pl-5">
                        +{benefitsList.length - 3} more perks
                      </p>
                    )}
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* Plan Action Bottom Sheet */}
      <MobileBottomSheet
        open={Boolean(actionSheetPlan)}
        onClose={() => setActionSheetPlan(null)}
        title={actionSheetPlan?.name || "Plan Actions"}
      >
        <div className="space-y-1 pb-2">
          <ActionSheetItem
            icon={Edit2}
            label="Edit Plan"
            onClick={() => {
              const target = actionSheetPlan;
              setActionSheetPlan(null);
              if (target) openEditForm(target);
            }}
          />
        </div>
      </MobileBottomSheet>

      {/* Full-Screen Add / Edit Plan Panel */}
      <MobileFullFormPanel
        open={formPanelOpen}
        onClose={() => setFormPanelOpen(false)}
        title={isEditMode ? "Edit Membership Plan" : "Add Membership Plan"}
        subtitle="Configure pricing, duration and member perks"
        submitLabel={isEditMode ? "Save Plan" : "Create Plan"}
        onSubmit={handleSavePlan}
        isSubmitting={saving}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div>
            <Label htmlFor="plans-plan-name" className="text-xs font-semibold">Plan Name *</Label>
            <Input id="plans-plan-name" name="name"
              autoComplete="off"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. Annual Elite or 1 month Plan"
              className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="plans-badge" className="text-xs font-semibold">Plan Badge / Highlight Tag</Label>
              <span className="text-[11px] text-muted-foreground font-medium">Suggestions:</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 mb-1.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, badge_text: "Recommended" })}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                  form.badge_text === "Recommended"
                    ? "bg-emerald-600/20 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold"
                    : "bg-muted/50 border-border text-muted-foreground hover:border-emerald-500/50"
                }`}
              >
                + Recommended
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, badge_text: "Basic Plan" })}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                  form.badge_text === "Basic Plan"
                    ? "bg-emerald-600/20 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold"
                    : "bg-muted/50 border-border text-muted-foreground hover:border-emerald-500/50"
                }`}
              >
                + Basic Plan
              </button>
              {form.badge_text && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, badge_text: "" })}
                  className="text-[11px] px-2 py-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <Input id="plans-badge" name="badge_text"
              autoComplete="off"
              value={form.badge_text}
              onChange={(e) => setForm({ ...form, badge_text: e.target.value })}
              placeholder="e.g. Recommended, Basic Plan, Trimester Plan..."
              className="rounded-xl h-11 text-xs sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="plans-price" className="text-xs font-semibold">Selling / Offer Price (₹) *</Label>
              <div className="relative mt-1">
                <IndianRupee className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input id="plans-price" name="price"
                  autoComplete="off"
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                  placeholder="3999"
                  className="pl-9 rounded-xl h-11 text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="plans-original-price" className="text-xs font-semibold">Regular / Original Price (₹)</Label>
                {form.original_price && parseFloat(form.original_price) > parseFloat(form.price) && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    {Math.round(((parseFloat(form.original_price) - parseFloat(form.price)) / parseFloat(form.original_price)) * 100)}% OFF
                  </span>
                )}
              </div>
              <div className="relative mt-1">
                <IndianRupee className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input id="plans-original-price" name="original_price"
                  autoComplete="off"
                  type="number"
                  value={form.original_price}
                  onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                  placeholder="e.g. 4999 (optional)"
                  className="pl-9 rounded-xl h-11 text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* Duration Value and Unit */}
          <div>
            <Label htmlFor="plans-duration-length" className="text-xs font-semibold">Duration Length *</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Input id="plans-duration-length" name="duration_value"
                autoComplete="off"
                type="number"
                min="1"
                value={form.duration_value}
                onChange={(e) => setForm({ ...form, duration_value: e.target.value })}
                required
                placeholder="30"
                className="rounded-xl h-11 text-xs"
              />
              <Select name="duration_unit"
                value={form.duration_unit}
                onValueChange={(val) => setForm({ ...form, duration_unit: val })}
              >
                <SelectTrigger id="plans-duration-unit" aria-label="Duration unit" className="rounded-xl h-11 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_UNITS.map((u) => (
                    <SelectItem key={u.unit} value={u.unit}>
                      {u.unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1.5 font-medium">
              Calculates to {calculateDays(form.duration_value, form.duration_unit)} total days.
            </p>
          </div>

          {/* Benefits & Perks with Title and Description */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Benefits & Perks</span>
              <span className="text-[11px] text-muted-foreground font-medium">
                {form.benefitsList.length} {form.benefitsList.length === 1 ? "perk" : "perks"} added
              </span>
            </div>

            {/* Inputs: Title and Perk Description */}
            <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-2">
              <div>
                <Label htmlFor="plans-perk-benefit-title" className="text-[11px] font-semibold text-foreground">
                  Perk / Benefit Title <span className="text-red-500">*</span>
                </Label>
                <Input id="plans-perk-benefit-title" name="benefitTitle"
                  autoComplete="off"
                  value={benefitTitle}
                  onChange={(e) => setBenefitTitle(e.target.value)}
                  placeholder="e.g. Steam & Sauna Recovery"
                  className="rounded-xl h-10 text-xs mt-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddBenefit();
                    }
                  }}
                />
              </div>

              <div>
                <Label htmlFor="plans-perk-description-details" className="text-[11px] font-semibold text-foreground">
                  Perk Description / Details
                </Label>
                <Input id="plans-perk-description-details" name="benefitDesc"
                  autoComplete="off"
                  value={benefitDesc}
                  onChange={(e) => setBenefitDesc(e.target.value)}
                  placeholder="e.g. Unlimited post-workout recovery zone access"
                  className="rounded-xl h-10 text-xs mt-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddBenefit();
                    }
                  }}
                />
              </div>

              <div className="pt-1 flex justify-end">
                <Button
                  type="button"
                  onClick={handleAddBenefit}
                  disabled={!benefitTitle.trim()}
                  className="bg-primary text-white rounded-xl px-4 text-xs font-bold h-9 gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Benefit
                </Button>
              </div>
            </div>

            {/* Popular perks quick suggestion pills */}
            {POPULAR_PLAN_BENEFITS && POPULAR_PLAN_BENEFITS.length > 0 && (
              <div className="pt-1">
                <p className="text-[11px] font-medium text-muted-foreground mb-1.5">
                  Popular suggestions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_PLAN_BENEFITS.map((p, i) => {
                    const title = typeof p === "string" ? p : p.title;
                    const desc = typeof p === "string" ? "" : p.description;
                    const alreadyAdded = form.benefitsList.some(
                      (item) => item.title.toLowerCase() === title.toLowerCase()
                    );
                    if (alreadyAdded) return null;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            benefitsList: [...prev.benefitsList, { title, description: desc }],
                          }));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-muted hover:bg-primary/10 hover:text-primary transition-colors border border-border"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Added Benefits List */}
            {form.benefitsList.length > 0 && (
              <div className="mt-2 space-y-2">
                {form.benefitsList.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2.5 p-2.5 rounded-xl bg-card border border-border text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-foreground block truncate">
                          {item.title}
                        </span>
                        {item.description && (
                          <span className="text-[11px] text-muted-foreground block leading-relaxed mt-0.5">
                            {item.description}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBenefit(idx)}
                      className="text-muted-foreground hover:text-red-600 p-1 shrink-0"
                      title="Remove perk"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border border-border">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Plan Availability
              </span>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {form.is_active ? "Status: ON (Active)" : "Status: OFF (Inactive)"}
              </p>
            </div>
            <PlanStatusRadioToggle
              active={Boolean(form.is_active)}
              onChange={(val) => setForm((prev) => ({ ...prev, is_active: val }))}
              size="md"
            />
          </div>
        </form>
      </MobileFullFormPanel>

      {/* View Plan Details */}
      {selectedPlan && (() => {
        const pl = selectedPlan;
        const benefits = parseBenefits(pl.benefits);
        const enrolled = memberCountByPlan[pl.id] || 0;
        const durationLabel = pl.duration_value
          ? `${pl.duration_value} ${pl.duration_unit || "Days"}`
          : `${pl.duration_days} Days`;
        return (
          <DetailPanel
            open={viewPanelOpen}
            onClose={() => setViewPanelOpen(false)}
            eyebrow="Membership Plan"
            title={pl.name}
            onEdit={() => openEditForm(pl)}
            onMore={() => setActionSheetPlan(pl)}
            footer={
              <>
                <Button
                  variant="outline"
                  onClick={() => openEditForm(pl)}
                  className="flex-1 rounded-xl h-11 text-xs font-bold border-border text-foreground hover:bg-muted"
                >
                  <Edit2 className="w-4 h-4 mr-1.5" /> Edit Plan
                </Button>
                <Button
                  onClick={() => handlePlanStatusChange(pl, !pl.is_active)}
                  className={`flex-1 rounded-xl h-11 text-xs font-bold text-white transition-colors ${
                    pl.is_active ? "bg-slate-800 hover:bg-slate-900" : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {pl.is_active ? "Deactivate Plan" : "Activate Plan"}
                </Button>
              </>
            }
          >
            <div className="p-4 bg-card rounded-2xl border border-border flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h3 className="font-extrabold text-2xl text-foreground">
                    ₹{(pl.price || 0).toLocaleString("en-IN")}
                  </h3>
                  {pl.original_price && Number(pl.original_price) > Number(pl.price) && (
                    <span className="text-sm text-muted-foreground line-through font-semibold">
                      ₹{Number(pl.original_price).toLocaleString("en-IN")}
                    </span>
                  )}
                  {pl.original_price && Number(pl.original_price) > Number(pl.price) && (
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      {Math.round(((Number(pl.original_price) - Number(pl.price)) / Number(pl.original_price)) * 100)}% OFF
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Valid for {pl.duration_days === 1 ? "1 day" : (pl.duration_days % 30 === 0 ? `${pl.duration_days / 30} month(s)` : `${pl.duration_days} days`)}
                </p>
              </div>
              <PlanStatusRadioToggle
                active={Boolean(pl.is_active)}
                onChange={(val) => handlePlanStatusChange(pl, val)}
                size="md"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <InfoTile label="Duration" value={durationLabel} />
              <InfoTile label="Members" value={enrolled} />
              <InfoTile
                label="Status"
                value={pl.is_active ? "Active" : "Inactive"}
                tone={pl.is_active ? "green" : "red"}
              />
            </div>

            <DetailSection title={`Included Benefits & Perks (${benefits.length})`} icon={Check}>
              {benefits.length > 0 ? (
                benefits.map((b, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0 border-b border-border/50 last:border-b-0 text-xs"
                  >
                    <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-foreground block">{b.title}</span>
                      {b.description && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                          {b.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No benefits listed.</p>
              )}
            </DetailSection>

            <DetailSection title="Plan Info" icon={Users}>
              {pl.badge_text && (
                <DetailRow label="Plan badge" value={pl.badge_text} />
              )}
              <DetailRow label="Enrolled members" value={`${enrolled}`} />
              <DetailRow label="Price per cycle" value={`₹${(pl.price || 0).toLocaleString("en-IN")}`} />
              {pl.original_price && Number(pl.original_price) > Number(pl.price) && (
                <DetailRow label="Original price" value={`₹${Number(pl.original_price).toLocaleString("en-IN")}`} />
              )}
              <DetailRow label="Duration" value={durationLabel === `${pl.duration_days} Days` ? durationLabel : `${durationLabel} (${pl.duration_days} days)`} />
              <DetailRow label="Created" value={pl.created_date} />
            </DetailSection>
          </DetailPanel>
        );
      })()}
    </div>
  );
}