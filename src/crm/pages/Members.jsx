import React, { useState, useMemo } from "react";
import { client } from "@/api/client";
import { useSessionQuery } from "../../shared/cache/useSessionQuery";
import {
  Users,
  Plus,
  Search,
  Phone,
  Calendar,
  Trash2,
  Edit2,
  RefreshCw,
  AlertTriangle,
  User,
  CreditCard,
  Wallet,
} from "lucide-react";
import {
  EmptyState,
  PageHeader,
  PageSkeleton,
  Badge,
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
import { format, addDays, differenceInDays } from "date-fns";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  STATUS_FILTERS,
  GENDER_OPTIONS,
  MEMBERSHIP_STATUSES,
  PAYMENT_STATUSES,
  MEMBER_PAYMENT_METHODS,
} from "@/data";

export default function Members() {
  const { toast } = useToast();
  const {
    data: rawMembers,
    setData: setMembers,
    isLoading: membersLoading,
    refetch: refetchMembers,
  } = useSessionQuery(
    "crm:entity:members:list:-created_date:500",
    () => client.entities.Member.list("-created_date", 500),
    { initialData: [] }
  );
  const {
    data: rawPlans,
    refetch: refetchPlans,
  } = useSessionQuery(
    "crm:entity:plans:list:-created_date:100",
    () => client.entities.MembershipPlan.list("-created_date", 100),
    { initialData: [] }
  );
  const {
    data: rawTrainers,
    refetch: refetchTrainers,
  } = useSessionQuery(
    "crm:entity:trainers:list:-created_date:100",
    () => client.entities.Trainer.list("-created_date", 100),
    { initialData: [] }
  );
  const members = useMemo(() => (Array.isArray(rawMembers) ? rawMembers : []), [rawMembers]);
  const plans = useMemo(() => (Array.isArray(rawPlans) ? rawPlans : []), [rawPlans]);
  const trainers = useMemo(() => (Array.isArray(rawTrainers) ? rawTrainers : []), [rawTrainers]);
  const loading = membersLoading && members.length === 0;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // Mobile Action Bottom Sheet State for "⋮"
  const [actionSheetMember, setActionSheetMember] = useState(null);

  // Modals / Full Screen Panels
  const [formPanelOpen, setFormPanelOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [viewPanelOpen, setViewPanelOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);

  // Operation state
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const initialForm = {
    id: null,
    name: "",
    phone: "",
    email: "",
    date_of_birth: "",
    gender: "",
    address: "",
    plan_id: "",
    start_date: format(new Date(), "yyyy-MM-dd"),
    end_date: "",
    status: "",
    payment_status: "",
    payment_method: "",
    paid_amount: "",
    trainer_id: "",
    source: "manual",
  };
  const [form, setForm] = useState(initialForm);

  const fetchData = async () => {
    try {
      await Promise.all([refetchMembers(), refetchPlans(), refetchTrainers()]);
    } catch (e) {
      console.error(e);
      toast({
        title: "Failed to load data",
        description: e.message,
        variant: "destructive",
      });
    }
  };

  const handlePlanOrDateChange = (newPlanId, newStartDate) => {
    if (!newPlanId || newPlanId === "none") {
      setForm((prev) => ({
        ...prev,
        plan_id: "",
        start_date: newStartDate || prev.start_date,
        end_date: "",
        paid_amount: "",
      }));
      return;
    }

    const plan = plans.find((p) => p.id === newPlanId);
    if (plan && newStartDate) {
      try {
        const start = new Date(newStartDate);
        const isDaily =
          Number(plan.duration_days) === 1 ||
          String(plan.name || "").toLowerCase().includes("day") ||
          String(plan.name || "").toLowerCase().includes("daily") ||
          String(plan.name || "").toLowerCase().includes("pass");

        let formattedEnd;
        let calculatedFee = Number(plan.price) || 0;

        if (isDaily) {
          if (form.end_date && new Date(form.end_date) >= start) {
            formattedEnd = form.end_date;
            const diff = Math.max(1, differenceInDays(new Date(formattedEnd), start) + 1);
            calculatedFee = calculatedFee * diff;
          } else {
            formattedEnd = format(start, "yyyy-MM-dd");
          }
        } else {
          const days = Math.max(1, Number(plan.duration_days) || 30);
          const computedEnd = addDays(start, days - 1);
          formattedEnd = format(computedEnd, "yyyy-MM-dd");
        }

        const today = new Date();
        const planDays = Number(plan.duration_days) || (isDaily ? 1 : 30);
        const computedStatus =
          new Date(formattedEnd) < today
            ? "inactive"
            : planDays > 7 && addDays(new Date(formattedEnd), -7) < today
            ? "expiring"
            : (form.status || "active");

        setForm((prev) => ({
          ...prev,
          plan_id: newPlanId,
          start_date: newStartDate,
          end_date: formattedEnd,
          status: prev.status || computedStatus,
          paid_amount: calculatedFee,
        }));
        return;
      } catch {
        // ignore
      }
    }
    setForm((prev) => ({
      ...prev,
      plan_id: newPlanId,
      start_date: newStartDate,
      paid_amount: plan?.price ?? prev.paid_amount,
    }));
  };

  const handleEndDateChange = (newEndDate) => {
    setForm((prev) => {
      const plan = plans.find((p) => p.id === prev.plan_id);
      let newFee = prev.paid_amount;
      if (plan) {
        const isDaily =
          Number(plan.duration_days) === 1 ||
          String(plan.name || "").toLowerCase().includes("day") ||
          String(plan.name || "").toLowerCase().includes("daily") ||
          String(plan.name || "").toLowerCase().includes("pass");
        if (isDaily && prev.start_date && newEndDate) {
          try {
            const s = new Date(prev.start_date);
            const e = new Date(newEndDate);
            if (e >= s) {
              const diff = Math.max(1, differenceInDays(e, s) + 1);
              newFee = (Number(plan.price) || 0) * diff;
            }
          } catch {
            // ignore
          }
        }
      }
      return {
        ...prev,
        end_date: newEndDate,
        paid_amount: newFee,
      };
    });
  };

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const matchSearch =
        !search ||
        m.name?.toLowerCase().includes(search.toLowerCase()) ||
        m.phone?.includes(search) ||
        m.email?.toLowerCase().includes(search.toLowerCase()) ||
        m.plan_name?.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === "all" || m.status === filter;
      return matchSearch && matchFilter;
    });
  }, [members, search, filter]);

  const openAddForm = () => {
    const startDate = format(new Date(), "yyyy-MM-dd");

    setForm({
      ...initialForm,
      plan_id: "",
      start_date: startDate,
      end_date: "",
      gender: "",
      status: "",
      payment_status: "",
      payment_method: "",
      paid_amount: "",
      trainer_id: "",
    });
    setIsEditMode(false);
    setFormPanelOpen(true);
  };

  const isManualMember = (member) => member?.is_editable ?? member?.source === "manual";

  const openEditForm = (member) => {
    if (!isManualMember(member)) {
      toast({
        title: "Cannot edit app member",
        description: "Members who joined via the mobile app cannot be edited from the CRM.",
        variant: "destructive",
      });
      return;
    }
    const plan = plans.find((p) => p.id === member.plan_id);
    setForm({
      id: member.id,
      name: member.name || "",
      phone: member.phone || "",
      email: member.email || "",
      date_of_birth: member.date_of_birth || "",
      gender: member.gender ? member.gender.toLowerCase() : "",
      address: member.address || "",
      plan_id: member.plan_id || "",
      start_date: member.start_date || format(new Date(), "yyyy-MM-dd"),
      end_date: member.expiry_date || "",
      status: member.status || "",
      payment_status: member.payment_status || "",
      payment_method: member.payment_method ? member.payment_method.toLowerCase() : "",
      paid_amount: member.paid_amount || plan?.price || "",
      trainer_id: member.trainer_id || "",
      source: member.source || "manual",
    });
    setIsEditMode(true);
    setActionSheetMember(null);
    setFormPanelOpen(true);
    if (viewPanelOpen) setViewPanelOpen(false);
  };

  const openViewProfile = (member) => {
    setSelectedMember(member);
    setActionSheetMember(null);
    setViewPanelOpen(true);
  };

  const handleSaveMember = async (e) => {
    if (e) e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast({
        title: "Validation error",
        description: "Full name and phone number are required.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const selectedPlan = plans.find((p) => p.id === form.plan_id);
      const selectedTrainer = trainers.find((t) => t.id === form.trainer_id && t.role !== "staff");

      const planFee = Number(form.paid_amount || selectedPlan?.price || 0);

      const memberPayload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        date_of_birth: form.date_of_birth,
        gender: form.gender && form.gender !== "none" ? form.gender.toLowerCase() : "",
        address: form.address,
        plan_id: form.plan_id && form.plan_id !== "none" ? form.plan_id : "",
        plan_name: selectedPlan ? selectedPlan.name : form.plan_name || "Custom Plan",
        paid_amount: planFee,
        payment_method: form.payment_method && form.payment_method !== "none" ? form.payment_method.toLowerCase() : "",
        trainer_id: form.trainer_id === "none" ? null : (selectedTrainer ? selectedTrainer.id : (form.trainer_id || null)),
        trainer_name: form.trainer_id === "none" ? null : (selectedTrainer ? selectedTrainer.name : null),
        start_date: form.start_date,
        expiry_date: form.end_date,
        status: form.status && form.status !== "none" ? form.status : (isEditMode ? (form.status || "active") : "active"),
        payment_status: form.payment_status && form.payment_status !== "none" ? form.payment_status : (isEditMode ? (form.payment_status || "paid") : "paid"),
        source: form.source,
      };

      if (isEditMode && form.id) {
        const updated = await client.entities.Member.update(form.id, memberPayload);
        setMembers((prev) => prev.map((m) => (m.id === form.id ? updated : m)));
        if (selectedMember?.id === form.id) setSelectedMember(updated);

        toast({
          title: "Member updated",
          description: `${updated.name}'s profile was saved successfully.`,
        });
      } else {
        const created = await client.entities.Member.create(memberPayload);
        setMembers((prev) => [created, ...prev]);

        toast({
          title: "Member created & enrolled",
          description: `${created.name} enrolled${
            form.payment_status === "paid" && planFee > 0
              ? ` · ₹${planFee.toLocaleString("en-IN")} recorded in Finance & Dashboard`
              : ""
          }!`,
        });
      }

      setFormPanelOpen(false);
    } catch (err) {
      toast({
        title: "Failed to save",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const promptDeleteMember = (member) => {
    if (!isManualMember(member)) {
      toast({
        title: "Cannot delete app member",
        description: "Members who joined via the mobile app cannot be deleted from the CRM.",
        variant: "destructive",
      });
      return;
    }
    setMemberToDelete(member);
    setActionSheetMember(null);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setDeleting(true);
    try {
      await client.entities.Member.delete(memberToDelete.id);
      setMembers((prev) => prev.filter((m) => m.id !== memberToDelete.id));
      if (selectedMember?.id === memberToDelete.id) {
        setViewPanelOpen(false);
        setSelectedMember(null);
      }
      toast({
        title: "Member deleted",
        description: `${memberToDelete.name} was permanently removed.`,
      });
      setDeleteConfirmOpen(false);
      setMemberToDelete(null);
    } catch (err) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleRenewMembership = async (member) => {
    try {
      const plan = plans.find((p) => p.id === member.plan_id) || plans[0];
      if (!plan) return;

      const currentExpiry = member.expiry_date ? new Date(member.expiry_date) : null;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const isStillActive = currentExpiry && currentExpiry >= today;
      const days = Math.max(1, Number(plan.duration_days) || 30);
      const newExpiry = isStillActive
        ? addDays(currentExpiry, days)
        : addDays(today, days - 1);
      const formatted = format(newExpiry, "yyyy-MM-dd");

      const updated = await client.entities.Member.update(member.id, {
        expiry_date: formatted,
        status: "active",
        payment_status: "paid",
      });

      setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m)));
      if (selectedMember?.id === member.id) setSelectedMember(updated);
      setActionSheetMember(null);

      toast({
        title: "Membership renewed",
        description: `${member.name} extended until ${format(newExpiry, "dd MMM yyyy")}.`,
      });
    } catch (err) {
      toast({ title: "Renewal failed", description: err.message, variant: "destructive" });
    }
  };

  const fmtDate = (d) => {
    if (!d) return null;
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? null : format(dt, "dd MMM yyyy");
  };
  const formatMethod = (m) => {
    if (!m) return "—";
    const clean = String(m).toLowerCase();
    const found = MEMBER_PAYMENT_METHODS.find((pm) => pm.value.toLowerCase() === clean);
    return found ? found.label : String(m).toUpperCase();
  };
  const calcAge = (dob) => {
    if (!dob) return null;
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) return null;
    return Math.floor(differenceInDays(new Date(), d) / 365.25);
  };

  if (loading && members.length === 0) {
    return <PageSkeleton cards={0} rows={6} />;
  }

  return (
    <div className="space-y-3.5">
      {/* Mobile-First Header: ← Members   + */}
      <PageHeader
        title="Members"
        subtitle={`${members.length} total members`}
        action={
          <button
            type="button"
            onClick={openAddForm}
            className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm hover:bg-primary/90 transition-all active:scale-95 touch-manipulation"
            aria-label="Add Member"
          >
            <Plus className="w-5 h-5" strokeWidth={2.6} />
          </button>
        }
      />

      {/* Full-Width Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input aria-label="Search by name, phone, email..." id="members-search-by-name-phone-email" name="search" autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone, email..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-card border border-border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground text-foreground"
        />
      </div>

      {/* Horizontally scrollable status filter tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1">
        {STATUS_FILTERS.map((f) => {
          const count =
            f.key === "all"
              ? members.length
              : members.filter((m) => m.status === f.key).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border shrink-0 touch-manipulation ${
                filter === f.key
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card border-border text-muted-foreground hover:bg-muted"
              }`}
            >
              {f.label}
              <span className="ml-1 opacity-80 text-[10px]">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Members List - Mobile Optimized Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search || filter !== "all" ? "No members match filter" : "No members yet"}
          description="Add your first member to start managing gym memberships, attendance, and coach assignments."
          action={
            <Button onClick={openAddForm} className="bg-primary text-white rounded-xl h-11 px-5 text-xs font-bold">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Member
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const daysLeft = m.expiry_date
              ? differenceInDays(new Date(m.expiry_date), new Date())
              : null;

            return (
              <div
                key={m.id}
                {...clickableCardProps(() => openViewProfile(m))}
                className="rounded-2xl bg-card border border-border p-4 shadow-xs flex flex-col gap-2.5 transition-all cursor-pointer hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                {/* 1. Top row: Status indicator + Name + Status Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-3 h-3 rounded-full shrink-0 ${
                        m.status === "active"
                          ? "bg-emerald-500"
                          : m.status === "expiring"
                          ? "bg-amber-500"
                          : "bg-red-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-base text-foreground truncate">
                        {m.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate font-medium">
                        {m.plan_name || "Monthly Basic"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant={
                        m.status === "active"
                          ? "green"
                          : m.status === "expiring"
                          ? "amber"
                          : "red"
                      }
                      className="capitalize shrink-0"
                    >
                      {m.status || "active"}
                    </Badge>
                    {isManualMember(m) && (
                      <RecordMoreButton onClick={() => setActionSheetMember(m)} />
                    )}
                  </div>
                </div>

                {/* 2. Middle Row: Phone & Expiry Info (Stacked readable) */}
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-1.5 pt-1 text-xs text-muted-foreground border-t border-border/60">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{m.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      {m.expiry_date
                        ? `Expires ${format(new Date(m.expiry_date), "dd MMM yyyy")}`
                        : "No expiry date"}
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Member Action Bottom Sheet (View, Edit, Renew, Delete) */}
      <MobileBottomSheet
        open={Boolean(actionSheetMember)}
        onClose={() => setActionSheetMember(null)}
        title={actionSheetMember?.name || "Member Actions"}
      >
        <div className="space-y-1 pb-2">
          {isManualMember(actionSheetMember) && (
            <>
              <ActionSheetItem
                icon={Edit2}
                label="Edit Member Details"
                onClick={() => actionSheetMember && openEditForm(actionSheetMember)}
              />
              <ActionSheetItem
                icon={RefreshCw}
                label="Renew Membership Plan"
                hint="Extends expiry by the plan duration"
                onClick={() => actionSheetMember && handleRenewMembership(actionSheetMember)}
              />
              <div className="pt-2 mt-1 border-t border-border">
                <ActionSheetItem
                  icon={Trash2}
                  tone="danger"
                  label="Delete Member"
                  onClick={() => actionSheetMember && promptDeleteMember(actionSheetMember)}
                />
              </div>
            </>
          )}
        </div>
      </MobileBottomSheet>

      {/* Full-Screen Add / Edit Member Panel for Mobile & Desktop */}
      <MobileFullFormPanel
        open={formPanelOpen}
        onClose={() => setFormPanelOpen(false)}
        title={isEditMode ? "Edit Member" : "Add Member"}
        subtitle={isEditMode ? "Update personal info and plan" : "Enroll a new gym member"}
        submitLabel={isEditMode ? "Save Changes" : "Create Member"}
        onSubmit={handleSaveMember}
        isSubmitting={saving}
      >
        <form onSubmit={handleSaveMember} className="space-y-5">
          {/* Section: Personal Information */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider text-primary flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Personal Information
            </h4>

            <div>
              <Label htmlFor="members-full-name" className="text-xs font-semibold">Full Name *</Label>
              <Input id="members-full-name" name="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                placeholder="Karan Mehra"
                className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
              />
            </div>

            <div>
              <Label htmlFor="members-phone-number" className="text-xs font-semibold">Phone Number *</Label>
              <Input id="members-phone-number" name="phone"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
                placeholder="+91 98787 66554"
                className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
              />
            </div>

            <div>
              <Label htmlFor="members-email-address" className="text-xs font-semibold">Email Address</Label>
              <Input id="members-email-address" name="email"
                autoComplete="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="karan@example.com"
                className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="members-gender" className="text-xs font-semibold">Gender</Label>
                <Select name="gender"
                  value={form.gender || "none"}
                  onValueChange={(val) => setForm({ ...form, gender: val === "none" ? "" : val })}
                >
                  <SelectTrigger id="members-gender" className="mt-1 rounded-xl h-11 text-xs">
                    <SelectValue placeholder="Select Gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select Gender</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="undisclosed">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="members-date-of-birth" className="text-xs font-semibold">Date of Birth</Label>
                <Input id="members-date-of-birth" name="date_of_birth"
                  autoComplete="off"
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  className="mt-1 rounded-xl h-11 text-xs"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="members-address" className="text-xs font-semibold">Address</Label>
              <Input id="members-address" name="address"
                autoComplete="street-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Apartment, Street address, City"
                className="mt-1 rounded-xl h-11 text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Section: Membership */}
          <div className="space-y-3 pt-4 border-t border-border">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider text-primary flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" /> Membership & Dates
            </h4>

            <div>
              <Label htmlFor="members-membership-plan" className="text-xs font-semibold">Membership Plan *</Label>
              <Select name="membership_plan"
                value={form.plan_id || "none"}
                onValueChange={(val) => handlePlanOrDateChange(val === "none" ? "" : val, form.start_date)}
              >
                <SelectTrigger id="members-membership-plan" className="mt-1 rounded-xl h-11 text-xs">
                  <SelectValue placeholder="Select Plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select Plan</SelectItem>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.duration_days}d) — ₹{(p.price || 0).toLocaleString("en-IN")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="members-start-date" className="text-xs font-semibold">Start Date</Label>
                <Input id="members-start-date" name="start_date"
                  autoComplete="off"
                  type="date"
                  value={form.start_date}
                  onChange={(e) => handlePlanOrDateChange(form.plan_id, e.target.value)}
                  className="mt-1 rounded-xl h-11 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="members-end-date" className="text-xs font-semibold">End Date</Label>
                <Input id="members-end-date" name="end_date"
                  autoComplete="off"
                  type="date"
                  value={form.end_date}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="mt-1 rounded-xl h-11 text-xs bg-muted/40 font-medium"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="members-assigned-trainer" className="text-xs font-semibold">Assigned Trainer</Label>
              <Select name="assigned_trainer"
                value={form.trainer_id || "none"}
                onValueChange={(val) => setForm({ ...form, trainer_id: val === "none" ? "" : val })}
              >
                <SelectTrigger id="members-assigned-trainer" className="mt-1 rounded-xl h-11 text-xs">
                  <SelectValue placeholder="Select Coach" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select Coach</SelectItem>
                  {trainers
                    .filter((t) => t.role !== "staff" || t.id === form.trainer_id)
                    .map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} ({t.specialization || "Fitness Coach"})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="members-membership-status" className="text-xs font-semibold">Membership Status</Label>
                <Select name="membership_status"
                  value={form.status || "none"}
                  onValueChange={(val) => setForm({ ...form, status: val === "none" ? "" : val })}
                >
                  <SelectTrigger id="members-membership-status" className="mt-1 rounded-xl h-11 text-xs">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select Status</SelectItem>
                    {MEMBERSHIP_STATUSES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="members-payment-status" className="text-xs font-semibold">Payment Status</Label>
                <Select name="payment_status"
                  value={form.payment_status || "none"}
                  onValueChange={(val) => setForm({ ...form, payment_status: val === "none" ? "" : val })}
                >
                  <SelectTrigger id="members-payment-status" className="mt-1 rounded-xl h-11 text-xs">
                    <SelectValue placeholder="Select Payment Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select Payment Status</SelectItem>
                    {PAYMENT_STATUSES.map((ps) => (
                      <SelectItem key={ps.value} value={ps.value}>
                        {ps.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Payment Method & Auto-Income Recording Details */}
            {form.payment_status === "paid" && (
              <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-2.5 animate-in fade-in">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <Label htmlFor="members-payment-method" className="text-xs font-semibold">Payment Method</Label>
                    <Select name="payment_method"
                      value={form.payment_method || "none"}
                      onValueChange={(val) => setForm({ ...form, payment_method: val === "none" ? "" : val })}
                    >
                      <SelectTrigger id="members-payment-method" className="mt-1 rounded-xl h-10 text-xs">
                        <SelectValue placeholder="Select Payment Method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select Payment Method</SelectItem>
                        <SelectItem value="upi">UPI (GPay / PhonePe)</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="members-plan-fee" className="text-xs font-semibold">Plan Fee (₹)</Label>
                    <Input id="members-plan-fee" name="paid_amount"
                      autoComplete="off"
                      type="number"
                      value={form.paid_amount}
                      onChange={(e) => setForm({ ...form, paid_amount: e.target.value })}
                      placeholder="Amount"
                      className="mt-1 rounded-xl h-10 text-xs"
                    />
                    {(() => {
                      const selPlan = plans.find((p) => p.id === form.plan_id);
                      const isDaily = selPlan && (
                        Number(selPlan.duration_days) === 1 ||
                        String(selPlan.name || "").toLowerCase().includes("day") ||
                        String(selPlan.name || "").toLowerCase().includes("daily") ||
                        String(selPlan.name || "").toLowerCase().includes("pass")
                      );
                      const dCount = (form.start_date && form.end_date)
                        ? Math.max(1, differenceInDays(new Date(form.end_date), new Date(form.start_date)) + 1)
                        : 1;
                      if (isDaily && dCount > 1) {
                        return (
                          <p className="text-[10px] text-primary font-semibold mt-1">
                            ₹{selPlan.price} × {dCount} days = ₹{selPlan.price * dCount}
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Automatically added to Finance & Dashboard income upon saving.
                  </span>
                </div>
              </div>
            )}
          </div>

        </form>
      </MobileFullFormPanel>

      {/* Member Details */}
      {selectedMember && (() => {
        const m = selectedMember;
        const daysLeft = m.expiry_date ? differenceInDays(new Date(m.expiry_date), new Date()) : null;
        const statusTone = m.status === "active" ? "green" : m.status === "expiring" ? "amber" : "red";
        const age = calcAge(m.date_of_birth);
        const plan = plans.find((p) => p.id === m.plan_id);
        const amount = Number(m.paid_amount ?? plan?.price ?? 0);
        return (
          <DetailPanel
            open={viewPanelOpen}
            onClose={() => setViewPanelOpen(false)}
            eyebrow="Member"
            title={m.name}
            onEdit={isManualMember(m) ? () => openEditForm(m) : undefined}
            onDelete={isManualMember(m) ? () => promptDeleteMember(m) : undefined}
            onMore={isManualMember(m) ? () => setActionSheetMember(m) : undefined}
            footer={
              isManualMember(m) ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => openEditForm(m)}
                    className="flex-1 rounded-xl h-11 text-xs font-bold border-border text-foreground hover:bg-muted"
                  >
                    <Edit2 className="w-4 h-4 mr-1.5" /> Edit Member
                  </Button>
                  <Button
                    onClick={() => handleRenewMembership(m)}
                    className="flex-1 rounded-xl h-11 text-xs font-bold bg-primary text-white"
                  >
                    <RefreshCw className="w-4 h-4 mr-1.5" /> Renew Plan
                  </Button>
                </>
              ) : undefined
            }
          >
            {/* Hero */}
            <div className="flex flex-col items-center text-center py-5 px-4 bg-card rounded-2xl border border-border">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-2xl shadow-sm mb-2.5">
                {m.name?.charAt(0).toUpperCase()}
              </div>
              <h3 className="font-bold text-lg text-foreground leading-tight">{m.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {[m.gender ? (m.gender.charAt(0).toUpperCase() + m.gender.slice(1)) : null, age !== null ? `${age} yrs` : null].filter(Boolean).join(" • ") || "—"}
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <Badge variant={statusTone} className="capitalize">
                  {m.status || "active"}
                </Badge>
                <Badge variant={m.payment_status === "unpaid" ? "red" : "green"} className="capitalize">
                  {m.payment_status || "paid"}
                </Badge>
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-2.5">
              <InfoTile
                label="Days Left"
                value={daysLeft === null ? "—" : daysLeft < 0 ? "Expired" : daysLeft}
                tone={daysLeft === null ? "default" : daysLeft < 0 ? "red" : daysLeft <= 7 ? "amber" : "green"}
              />
              <InfoTile label="Plan Fee" value={`₹${amount.toLocaleString("en-IN")}`} />
              <InfoTile label="Source" value={m.source ? String(m.source).replace(/[-_]/g, " ") : "—"} />
            </div>

            <DetailSection title="Contact" icon={Phone}>
              <DetailRow label="Phone" value={m.phone} />
              <DetailRow label="Email" value={m.email} />
              <DetailRow label="Address" value={m.address} />
              <DetailRow label="Date of birth" value={fmtDate(m.date_of_birth)} />
            </DetailSection>

            <DetailSection title="Membership" icon={CreditCard}>
              <DetailRow label="Plan" value={m.plan_name} />
              <DetailRow label="Start date" value={fmtDate(m.start_date)} />
              <DetailRow label="Expiry date" value={fmtDate(m.expiry_date)} />
              <DetailRow label="Joined" value={fmtDate(m.created_date)} />
              <DetailRow label="Assigned trainer" value={m.trainer_name || "No trainer assigned"} />
            </DetailSection>

            <DetailSection title="Payment" icon={Wallet}>
              <DetailRow label="Status">
                <span className={m.payment_status === "unpaid" ? "text-red-600" : "text-emerald-600"}>
                  {(m.payment_status || "paid").replace(/^./, (c) => c.toUpperCase())}
                </span>
              </DetailRow>
              <DetailRow label="Amount" value={`₹${amount.toLocaleString("en-IN")}`} />
              <DetailRow label="Method" value={formatMethod(m.payment_method)} />
            </DetailSection>
          </DetailPanel>
        );
      })()}

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="rounded-3xl bg-card border border-border max-w-sm">
          <AlertDialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mb-1">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              Delete Member?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to permanently delete{" "}
              <strong className="text-foreground">{memberToDelete?.name}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-3 gap-2">
            <AlertDialogCancel
              disabled={deleting}
              className="rounded-xl h-11 border-border text-xs font-semibold"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="rounded-xl h-11 bg-red-600 text-white text-xs font-bold"
            >
              {deleting ? "Deleting..." : "Delete Member"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}