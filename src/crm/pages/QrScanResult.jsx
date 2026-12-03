import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { differenceInDays, format } from "date-fns";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Phone,
  ScanLine,
  User,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui-shared";
import { DetailRow, DetailSection, InfoTile } from "@/components/record-ui";
import QrScannerDialog from "@/components/QrScannerDialog";
import { client } from "@/api/client";
import { useSessionQuery } from "../../shared/cache/useSessionQuery";

const TONE_MAP = {
  ok: {
    Icon: CheckCircle2,
    box: "border-emerald-500/30 bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-400",
    title: "Checked in",
  },
  duplicate: {
    Icon: AlertTriangle,
    box: "border-amber-500/30 bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    title: "Already checked in today",
  },
  expired: {
    Icon: XCircle,
    box: "border-red-500/30 bg-red-500/10",
    text: "text-red-600 dark:text-red-400",
    title: "Subscription finished",
  },
  not_started: {
    Icon: AlertTriangle,
    box: "border-amber-500/30 bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    title: "Subscription not active yet",
  },
  wrong_gym: {
    Icon: XCircle,
    box: "border-red-500/30 bg-red-500/10",
    text: "text-red-600 dark:text-red-400",
    title: "Not valid at this gym",
  },
  unknown: {
    Icon: XCircle,
    box: "border-red-500/30 bg-red-500/10",
    text: "text-red-600 dark:text-red-400",
    title: "QR code not recognised",
  },
};

export default function QrScanResult() {
  const location = useLocation();
  const navigate = useNavigate();
  const scanResult = location.state?.scanResult || null;
  const returnTo = location.state?.returnTo || "/";

  const [scannerOpen, setScannerOpen] = useState(false);
  const [fetchedMember, setFetchedMember] = useState(null);

  const { data: rawMembers } = useSessionQuery(
    "crm:entity:members:list:-created_date:500",
    () => client.entities.Member.list("-created_date", 500).catch(() => []),
    { initialData: [] }
  );
  const members = Array.isArray(rawMembers) ? rawMembers : [];

  const memberId = scanResult?.member?.id;

  useEffect(() => {
    setFetchedMember(null);
    if (!memberId) return;
    const hasDetails = Boolean(scanResult?.member?.phone || scanResult?.member?.expiry_date);
    if (hasDetails) return;

    let cancelled = false;
    client.entities.Member.get(memberId)
      .then((res) => {
        if (!cancelled && res) setFetchedMember(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [memberId, scanResult?.member?.phone, scanResult?.member?.expiry_date]);

  const handleGoBack = () => {
    if (returnTo && returnTo !== "/scan-result") {
      navigate(returnTo);
    } else {
      navigate("/");
    }
  };

  if (!scanResult) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-6">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleGoBack} className="rounded-xl">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Go Back
          </Button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-4">
          <p className="text-sm font-semibold text-foreground">No scan result to display</p>
          <p className="text-xs text-muted-foreground">
            Scan a member&apos;s QR code to view their membership details.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button onClick={() => setScannerOpen(true)} className="rounded-xl">
              <ScanLine className="mr-2 h-4 w-4" /> Open Scanner
            </Button>
            <Button variant="outline" onClick={handleGoBack} className="rounded-xl">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </Button>
          </div>
        </div>
        <QrScannerDialog open={scannerOpen} onOpenChange={setScannerOpen} members={members} />
      </div>
    );
  }

  const tone = TONE_MAP[scanResult.kind] || TONE_MAP.unknown;
  const cachedMatch = memberId ? members.find((m) => String(m.id) === String(memberId)) : null;
  const member = scanResult.member
    ? { ...cachedMatch, ...fetchedMember, ...scanResult.member }
    : null;

  const expiryDate = member?.expiry_date || scanResult.end_date || "";
  const daysLeft = expiryDate ? differenceInDays(new Date(expiryDate), new Date()) : null;
  const statusTone =
    member?.status === "active" ? "green" : member?.status === "expiring" ? "amber" : "red";

  const fmtDate = (d) => {
    if (!d) return null;
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? null : format(dt, "dd MMM yyyy");
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 pb-8">
      {/* Top navigation bar */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleGoBack}
          className="rounded-xl h-10 px-3.5 text-xs font-semibold"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Go Back
        </Button>
        <Button
          size="sm"
          onClick={() => setScannerOpen(true)}
          className="rounded-xl h-10 px-4 text-xs font-semibold bg-primary text-primary-foreground"
        >
          <ScanLine className="mr-1.5 h-4 w-4" /> Scan Again
        </Button>
      </div>

      {/* Scan Status Banner */}
      <div className={`rounded-2xl border p-4 ${tone.box}`} role="status">
        <div className={`flex items-center gap-2 text-sm font-bold ${tone.text}`}>
          <tone.Icon className="h-5 w-5 shrink-0" />
          <span>{tone.title}</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {scanResult.kind === "ok" && scanResult.time
            ? `Checked in at ${scanResult.time}`
            : scanResult.kind === "duplicate" && scanResult.time
            ? `${scanResult.message || "Already checked in today."} (First scan: ${scanResult.time})`
            : scanResult.message || scanResult.code}
        </p>
      </div>

      {/* Membership Details */}
      {member ? (
        <>
          <div className="flex flex-col items-center text-center py-5 px-4 bg-card rounded-2xl border border-border">
            <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-2xl shadow-sm mb-2.5">
              {(member.name || "M").charAt(0).toUpperCase()}
            </div>
            <h2 className="font-bold text-lg text-foreground leading-tight">
              {member.name || "Member"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {member.plan_name || "Active Plan"}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2.5">
              {member.status && (
                <Badge variant={statusTone} className="capitalize">
                  {member.status}
                </Badge>
              )}
              {member.payment_status && (
                <Badge
                  variant={member.payment_status === "unpaid" ? "red" : "green"}
                  className="capitalize"
                >
                  {member.payment_status}
                </Badge>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <InfoTile
              label="Days Left"
              value={daysLeft === null ? "—" : daysLeft < 0 ? "Expired" : daysLeft}
              tone={
                daysLeft === null
                  ? "default"
                  : daysLeft < 0
                  ? "red"
                  : daysLeft <= 7
                  ? "amber"
                  : "green"
              }
            />
            <InfoTile
              label="Scan Time"
              value={scanResult.time || "—"}
            />
            <InfoTile
              label="Source"
              value={member.source ? String(member.source).replace(/[-_]/g, " ") : "—"}
            />
          </div>

          <DetailSection title="Membership Details" icon={CreditCard}>
            <DetailRow label="Plan" value={member.plan_name} />
            <DetailRow label="Booking #" value={scanResult.booking_number} />
            <DetailRow label="Start date" value={fmtDate(member.start_date)} />
            <DetailRow label="Expiry date" value={fmtDate(expiryDate)} />
            <DetailRow label="Assigned trainer" value={member.trainer_name || "No trainer assigned"} />
          </DetailSection>

          {(member.phone || member.email) && (
            <DetailSection title="Contact" icon={Phone}>
              <DetailRow label="Phone" value={member.phone} />
              <DetailRow label="Email" value={member.email} />
            </DetailSection>
          )}
        </>
      ) : (
        <DetailSection title="Scan Info" icon={User}>
          <DetailRow label="QR Code" value={scanResult.code || "—"} />
          <DetailRow label="Details" value={scanResult.message || "No membership record found."} />
        </DetailSection>
      )}

      {/* Bottom Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
        <Button
          onClick={() => setScannerOpen(true)}
          className="flex-1 h-11 rounded-xl text-sm font-bold bg-primary text-primary-foreground"
        >
          <ScanLine className="mr-2 h-4 w-4" /> Scan Another QR
        </Button>
        <Button
          variant="outline"
          onClick={handleGoBack}
          className="flex-1 h-11 rounded-xl text-sm font-bold"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </Button>
      </div>

      <QrScannerDialog open={scannerOpen} onOpenChange={setScannerOpen} members={members} />
    </div>
  );
}
