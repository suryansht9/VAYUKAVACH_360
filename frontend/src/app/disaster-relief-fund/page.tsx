"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Globe,
  History,
  Landmark,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";
import {
  FundRole,
  ReliefFundDashboard,
  TransparencyPortalData,
  formatMoney,
  reliefFundApi,
} from "@/lib/reliefFundApi";
import { fetchGlobalDisasters } from "@/lib/globalDataService";
import { DisasterEvent } from "@/lib/globalTypes";

type TabId =
  | "overview"
  | "organizations"
  | "commitments"
  | "releases"
  | "audit"
  | "transparency";

const ROLE_LABELS: Record<FundRole, { label: string; desc: string; color: string }> = {
  PUBLIC_VIEWER: {
    label: "Public Viewer",
    desc: "Read-only access. Cannot commit, allocate, approve, or release funds.",
    color: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  },
  ORG_ADMIN: {
    label: "Org Admin",
    desc: "Can commit funds, allocate projects, and submit release requests.",
    color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  },
  APPROVING_OFFICER: {
    label: "Approving Officer",
    desc: "Can review, approve, reject, or log partner release of committed funds.",
    color: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  COMPLIANCE_REVIEWER: {
    label: "Compliance Reviewer",
    desc: "Can verify organizations, log escrow receipts, and record partner payouts.",
    color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
};

function verificationBadge(status: string) {
  switch (status) {
    case "VERIFIED_DEMO":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" /> Verified (DEMO)
        </span>
      );
    case "UNDER_VERIFICATION":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          <Clock className="w-3 h-3" /> Under Verification
        </span>
      );
    case "REJECTED":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30">
          <XCircle className="w-3 h-3" /> Rejected
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <Clock className="w-3 h-3" /> Pending Review
        </span>
      );
  }
}

function releaseStatusBadge(status: string) {
  switch (status) {
    case "RELEASED_BY_PARTNER":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "APPROVED_PENDING_PARTNER_PAYOUT":
      return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    case "UNDER_REVIEW":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "REJECTED":
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    default:
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export default function DisasterReliefFundPage() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [role, setRole] = useState<FundRole>("PUBLIC_VIEWER");
  const [actorName, setActorName] = useState("Demo User");

  const [dashboard, setDashboard] = useState<ReliefFundDashboard | null>(null);
  const [transparency, setTransparency] = useState<TransparencyPortalData | null>(null);
  const [activeDisasters, setActiveDisasters] = useState<DisasterEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Forms
  const [orgForm, setOrgForm] = useState({
    name: "",
    org_type: "NGO",
    contact_person: "",
    official_email: "",
    country: "India",
    funding_purpose: "",
  });

  const [cmtForm, setCmtForm] = useState({
    organization_id: "",
    amount: "50000",
    currency: "USD",
    intended_category: "Cyclone preparedness",
    target_country: "India",
    target_region: "",
    funding_purpose: "",
    release_conditions: "Requires verified advisory + approving officer review + regulated partner bank settlement.",
    approving_officers: "Program Director, Finance Officer",
    linked_event_ref: "",
  });

  const [allocForm, setAllocForm] = useState({
    commitment_id: "",
    project_name: "",
    disaster_category: "Temporary shelters",
    region: "",
    amount: "15000",
    purpose: "",
    public_visibility: true,
    linked_event_ref: "",
  });

  const [relForm, setRelForm] = useState({
    commitment_id: "",
    allocation_id: "",
    amount: "10000",
    purpose: "",
    region: "",
    trigger_context: "Manual preparedness release request (no automatic payout).",
    supporting_document_name: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setBackendError(null);
    try {
      const [dash, trans] = await Promise.all([
        reliefFundApi.getDashboard(),
        reliefFundApi.getTransparency(),
      ]);
      setDashboard(dash);
      setTransparency(trans);
      if (dash.organizations.length > 0 && !cmtForm.organization_id) {
        setCmtForm((p) => ({ ...p, organization_id: dash.organizations[0].id }));
      }
      if (dash.commitments.length > 0 && !allocForm.commitment_id) {
        setAllocForm((p) => ({ ...p, commitment_id: dash.commitments[0].id }));
        setRelForm((p) => ({ ...p, commitment_id: dash.commitments[0].id }));
      }
    } catch (err: any) {
      setBackendError(
        err?.message ||
          "Could not connect to the FastAPI backend on http://localhost:8000. Start the backend server to manage relief fund records."
      );
    } finally {
      setLoading(false);
    }
  }, [allocForm.commitment_id, cmtForm.organization_id]);

  useEffect(() => {
    loadData();
    fetchGlobalDisasters()
      .then((res) => setActiveDisasters(res.events.slice(0, 4)))
      .catch(() => setActiveDisasters([]));
  }, [loadData]);

  const notify = (type: "ok" | "err", text: string) => {
    setBannerMsg({ type, text });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRegisterOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await reliefFundApi.registerOrganization(orgForm);
      notify(
        "ok",
        `Registered "${created.name}" (${created.id}) with status PENDING_REVIEW. Verification check required before approval.`
      );
      setOrgForm({
        name: "",
        org_type: "NGO",
        contact_person: "",
        official_email: "",
        country: "India",
        funding_purpose: "",
      });
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOrg = async (orgId: string, status: string) => {
    setBusy(true);
    try {
      await reliefFundApi.verifyOrganization(orgId, {
        status,
        reviewer_name: actorName || "Compliance Reviewer",
        reviewer_role: role,
        notes: `Demo workflow status updated to ${status}.`,
      });
      notify("ok", `Organization ${orgId} verification updated to ${status}.`);
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCommitment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await reliefFundApi.createCommitment({
        ...cmtForm,
        amount: Number(cmtForm.amount),
        actor_name: actorName,
        actor_role: role,
      });
      notify(
        "ok",
        `Commitment ${created.id} created for ${formatMoney(created.amount, created.currency)} (status: COMMITTED — not yet received).`
      );
      setCmtForm((p) => ({ ...p, target_region: "", funding_purpose: "", linked_event_ref: "" }));
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordReceipt = async (commitmentId: string, maxRemaining: number, currency: string) => {
    const input = window.prompt(
      `DEMO ONLY: Enter amount received in regulated partner escrow (${currency}). Max remaining: ${maxRemaining}`,
      String(Math.min(maxRemaining, 25000))
    );
    if (!input) return;
    const amt = Number(input);
    if (!amt || amt <= 0) return;
    setBusy(true);
    try {
      await reliefFundApi.recordReceipt(commitmentId, {
        amount: amt,
        actor_name: actorName,
        actor_role: role,
        reference: `DEMO-ESCROW-${Date.now().toString().slice(-5)}`,
      });
      notify("ok", `Logged demo receipt of ${formatMoney(amt, currency)} for ${commitmentId}. No real money held.`);
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await reliefFundApi.createAllocation({
        ...allocForm,
        amount: Number(allocForm.amount),
        actor_name: actorName,
        actor_role: role,
      });
      notify(
        "ok",
        `Allocated ${formatMoney(created.amount, created.currency)} to "${created.project_name}" (${created.id}).`
      );
      setAllocForm((p) => ({ ...p, project_name: "", region: "", purpose: "", linked_event_ref: "" }));
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await reliefFundApi.createReleaseRequest({
        ...relForm,
        allocation_id: relForm.allocation_id || undefined,
        amount: Number(relForm.amount),
        requested_by: actorName,
        actor_role: role,
      });
      notify("ok", `Release request ${created.id} submitted for review (manual approval required).`);
      setRelForm((p) => ({ ...p, purpose: "", region: "", supporting_document_name: "" }));
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReleaseAction = async (
    requestId: string,
    action: "REVIEW" | "APPROVE" | "RELEASE" | "REJECT"
  ) => {
    setBusy(true);
    try {
      const updated = await reliefFundApi.actOnRelease(requestId, {
        action,
        actor_name: actorName,
        actor_role: role,
        note: `Action ${action} triggered via Disaster Relief Fund workflow console.`,
      });
      notify(
        "ok",
        `${requestId} updated to ${updated.status}${
          updated.transaction_reference ? ` (Ref: ${updated.transaction_reference})` : ""
        }.`
      );
      await loadData();
    } catch (err: any) {
      notify("err", err.message);
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: TabId; label: string; icon: any }> = [
    { id: "overview", label: "Dashboard", icon: Wallet },
    { id: "organizations", label: "Organizations", icon: Building2 },
    { id: "commitments", label: "Commit & Allocate", icon: Landmark },
    { id: "releases", label: "Release Workflow", icon: ShieldCheck },
    { id: "audit", label: "Audit Log", icon: History },
    { id: "transparency", label: "Transparency Portal", icon: Eye },
  ];

  const isPrivileged = role !== "PUBLIC_VIEWER";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-start space-x-3">
          <Link
            href="/"
            className="w-9 h-9 mt-0.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 transition-colors border border-white/10 flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Disaster Relief Fund
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                DEMO DATA / PROTOTYPE
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-1">
              &ldquo;Prepare funds before disasters. Release support when communities need it.&rdquo;
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Organizations can prepare disaster-response funds in advance and manage how support is approved and released when emergencies occur.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Disaster Relief Fund (Prototype)"
            status="Working"
            whatItDoes="A structured funding commitment, project allocation, approval workflow, audit trail, and public transparency portal for disaster preparedness."
            howItWorks="Organizations register (starting as Pending Review), commit funds in global currencies, allocate to preparedness projects, and submit manual release requests that require authorized officer approvals before logging a partner payout reference."
            dataUsed="Persistent JSON store on the VayuKavach 360 backend (clearly labeled DEMO DATA), plus live GDACS disaster alerts for situational awareness only."
            limitations="This app is NOT a regulated bank or escrow custodian and does NOT hold or move real money. Real transactions require a licensed bank/escrow partner, KYC/AML compliance, and authenticated user accounts."
          />
          <button
            onClick={loadData}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Honest Financial Safety Disclaimer */}
      <div className="rounded-2xl bg-amber-500/[0.06] border border-amber-500/25 p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-100/90 space-y-1">
          <p className="font-semibold text-amber-300">
            Financial Safety Notice — Coordination &amp; Workflow Prototype (Not a Bank)
          </p>
          <p className="text-zinc-300 leading-relaxed">
            VayuKavach 360 does <strong className="text-white">not</strong> hold real money, act as an escrow custodian, or automatically release funds based on weather warnings. All amounts shown below are clearly labeled <strong className="text-amber-300">DEMO DATA</strong>. Real financial disbursement requires an authorized regulated bank/payment partner, verified KYC, and multi-officer approval.
          </p>
        </div>
      </div>

      {/* Simulated Role Switcher (to test access permissions) */}
      <div className="rounded-2xl bg-[#0D111C] border border-white/[0.08] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <div>
            <div className="text-xs font-semibold text-white">
              Role-Based Access Control (Prototype Simulator)
            </div>
            <div className="text-[11px] text-zinc-400">{ROLE_LABELS[role].desc}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={actorName}
            onChange={(e) => setActorName(e.target.value)}
            placeholder="Your Name / Officer"
            className="px-2.5 py-1.5 rounded-lg bg-[#080A10] border border-white/15 text-xs text-white w-40"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as FundRole)}
            className="px-3 py-1.5 rounded-lg bg-[#080A10] border border-white/15 text-xs text-white"
            aria-label="Select prototype access role"
          >
            {(Object.keys(ROLE_LABELS) as FundRole[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r].label}
              </option>
            ))}
          </select>
          <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${ROLE_LABELS[role].color}`}>
            Active: {ROLE_LABELS[role].label}
          </span>
        </div>
      </div>

      {/* Notification Banner */}
      {bannerMsg && (
        <div
          className={`rounded-xl p-3.5 text-xs border flex items-center justify-between gap-3 ${
            bannerMsg.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
              : "bg-rose-500/10 border-rose-500/30 text-rose-200"
          }`}
        >
          <span>{bannerMsg.text}</span>
          <button onClick={() => setBannerMsg(null)} className="text-zinc-400 hover:text-white text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Backend Error */}
      {backendError && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-5 text-sm text-rose-200 space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4" /> Backend API Unavailable
          </div>
          <p className="text-xs text-rose-100/80">{backendError}</p>
          <p className="text-[11px] text-zinc-400">
            Run <code className="text-cyan-300">python run_backend.py</code> from the project root and click Refresh.
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#0D111C] p-1.5 rounded-2xl border border-white/[0.08]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition ${
                active
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? "text-cyan-400" : "text-zinc-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {!loading && dashboard && (
        <>
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Totals Separated by Currency (honest accounting!) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">
                    Funding Summary by Currency (DEMO RECORDS)
                  </h2>
                  <span className="text-[11px] text-zinc-400">
                    Currencies are shown separately and never mixed without live FX rates.
                  </span>
                </div>

                {dashboard.totals_by_currency.map((tot) => (
                  <div
                    key={tot.currency}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-cyan-400">
                        {tot.currency} LEDGER (DEMO)
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Unreceived commitment: {formatMoney(tot.unreceived_commitment, tot.currency)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                      {[
                        { label: "Total Committed", val: tot.committed, tone: "text-white" },
                        { label: "Received (Partner Escrow)", val: tot.received, tone: "text-cyan-300" },
                        { label: "Available from Received", val: tot.available_from_received, tone: "text-emerald-300" },
                        { label: "Allocated to Projects", val: tot.allocated, tone: "text-amber-300" },
                        { label: "Released by Partner", val: tot.released, tone: "text-indigo-300" },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-xl bg-[#0D1322] border border-white/[0.06] p-3.5"
                        >
                          <div className="text-[11px] text-zinc-400">{kpi.label}</div>
                          <div className={`text-lg font-bold mt-1 ${kpi.tone}`}>
                            {formatMoney(kpi.val, tot.currency)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Operational Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Registered Organizations", value: dashboard.counts.organizations_total },
                  { label: "Orgs Pending Review", value: dashboard.counts.organizations_pending_verification },
                  { label: "Pending Release Approvals", value: dashboard.counts.pending_approvals },
                  { label: "Audit Log Entries", value: dashboard.counts.audit_entries_total },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4"
                  >
                    <div className="text-[11px] text-zinc-400">{s.label}</div>
                    <div className="text-2xl font-bold text-white mt-1">{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Live Disaster Context Bridge (No Auto-Release) */}
              <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Globe className="w-4 h-4 text-cyan-400" />
                      Active Global Disaster Context (For Preparedness Planning Only)
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Live alerts help organizations identify regions where relief planning may be needed. Funds are NEVER auto-released.
                    </p>
                  </div>
                  <Link
                    href="/risk-intelligence"
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    Open 48-Hour Risk Intelligence →
                  </Link>
                </div>

                {activeDisasters.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    No active disaster feeds loaded right now. Check Open Data or Command Center for provider status.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeDisasters.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl bg-[#0D1322] border border-white/[0.06] p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{ev.name}</div>
                          <div className="text-[11px] text-zinc-400 mt-0.5">
                            {ev.categoryLabel} · {ev.country} · Source: {ev.source}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setCmtForm((p) => ({
                              ...p,
                              target_country: ev.country,
                              target_region: ev.location,
                              linked_event_ref: ev.id,
                            }));
                            setActiveTab("commitments");
                          }}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 hover:bg-cyan-400/25 flex-shrink-0"
                        >
                          Plan Aid
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORGANIZATIONS */}
          {activeTab === "organizations" && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <form
                onSubmit={handleRegisterOrg}
                className="lg:col-span-2 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-cyan-400" /> Register Organization Profile
                </h2>
                <p className="text-[11px] text-zinc-400">
                  New organizations always start as <strong className="text-amber-300">Pending Review</strong> until checked by a compliance reviewer.
                </p>

                <input
                  required
                  placeholder="Organization Name"
                  value={orgForm.name}
                  onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <select
                  value={orgForm.org_type}
                  onChange={(e) => setOrgForm({ ...orgForm, org_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                >
                  {dashboard.reference_lists.organization_types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Contact Person"
                  value={orgForm.contact_person}
                  onChange={(e) => setOrgForm({ ...orgForm, contact_person: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <input
                  required
                  type="email"
                  placeholder="Official Email"
                  value={orgForm.official_email}
                  onChange={(e) => setOrgForm({ ...orgForm, official_email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <input
                  required
                  placeholder="Country"
                  value={orgForm.country}
                  onChange={(e) => setOrgForm({ ...orgForm, country: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Disaster Funding Purpose"
                  value={orgForm.funding_purpose}
                  onChange={(e) => setOrgForm({ ...orgForm, funding_purpose: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <button
                  disabled={busy}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 disabled:opacity-50"
                >
                  Submit Organization Profile
                </button>
              </form>

              <div className="lg:col-span-3 space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Registered Organizations ({dashboard.organizations.length})
                </h2>
                {dashboard.organizations.map((org) => (
                  <div
                    key={org.id}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">{org.name}</div>
                        <div className="text-[11px] text-zinc-400">
                          {org.org_type} · {org.country} · ID: <span className="font-mono">{org.id}</span>
                        </div>
                      </div>
                      {verificationBadge(org.verification_status)}
                    </div>
                    <p className="text-xs text-zinc-300">{org.funding_purpose}</p>
                    <div className="text-[11px] text-zinc-400">
                      Contact: {org.contact_person} ({org.official_email}) · {org.verification_notes}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        disabled={busy}
                        onClick={() => handleVerifyOrg(org.id, "UNDER_VERIFICATION")}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-zinc-200"
                      >
                        Mark Under Verification
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => handleVerifyOrg(org.id, "VERIFIED_DEMO")}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] text-emerald-300"
                      >
                        Verify (DEMO)
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => handleVerifyOrg(org.id, "REJECTED")}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] text-rose-300"
                      >
                        Reject
                      </button>
                      {!isPrivileged && (
                        <span className="text-[10px] text-zinc-500 self-center">
                          (Switch role above to test permission enforcement)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMMITMENTS & ALLOCATIONS */}
          {activeTab === "commitments" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Create Commitment */}
                <form
                  onSubmit={handleCreateCommitment}
                  className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3"
                >
                  <h2 className="text-sm font-semibold text-white">
                    Create Preparedness Funding Commitment
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Requires Org Admin, Approving Officer, or Compliance Reviewer role.
                  </p>
                  <select
                    required
                    value={cmtForm.organization_id}
                    onChange={(e) => setCmtForm({ ...cmtForm, organization_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  >
                    {dashboard.organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.verification_status})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="number"
                      min="1"
                      placeholder="Amount"
                      value={cmtForm.amount}
                      onChange={(e) => setCmtForm({ ...cmtForm, amount: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    />
                    <select
                      value={cmtForm.currency}
                      onChange={(e) => setCmtForm({ ...cmtForm, currency: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    >
                      {dashboard.reference_lists.currencies.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <select
                    value={cmtForm.intended_category}
                    onChange={(e) => setCmtForm({ ...cmtForm, intended_category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  >
                    {dashboard.reference_lists.disaster_categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Target Country"
                      value={cmtForm.target_country}
                      onChange={(e) => setCmtForm({ ...cmtForm, target_country: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    />
                    <input
                      required
                      placeholder="Target Region / State"
                      value={cmtForm.target_region}
                      onChange={(e) => setCmtForm({ ...cmtForm, target_region: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <input
                    required
                    placeholder="Funding Purpose"
                    value={cmtForm.funding_purpose}
                    onChange={(e) => setCmtForm({ ...cmtForm, funding_purpose: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <input
                    placeholder="Release Conditions"
                    value={cmtForm.release_conditions}
                    onChange={(e) => setCmtForm({ ...cmtForm, release_conditions: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <input
                    placeholder="Authorized Approving Officers (comma-separated)"
                    value={cmtForm.approving_officers}
                    onChange={(e) => setCmtForm({ ...cmtForm, approving_officers: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <button
                    disabled={busy}
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 disabled:opacity-50"
                  >
                    Create Commitment (DEMO)
                  </button>
                </form>

                {/* Allocate to Project */}
                <form
                  onSubmit={handleCreateAllocation}
                  className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3"
                >
                  <h2 className="text-sm font-semibold text-white">
                    Allocate Funds to Preparedness Project
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Assign a portion of an existing commitment to a specific community project.
                  </p>
                  <select
                    required
                    value={allocForm.commitment_id}
                    onChange={(e) => setAllocForm({ ...allocForm, commitment_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  >
                    {dashboard.commitments.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {formatMoney(c.amount - c.allocated_amount, c.currency)} unallocated
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Project Name"
                    value={allocForm.project_name}
                    onChange={(e) => setAllocForm({ ...allocForm, project_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={allocForm.disaster_category}
                      onChange={(e) => setAllocForm({ ...allocForm, disaster_category: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    >
                      {dashboard.reference_lists.disaster_categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      min="1"
                      placeholder="Amount"
                      value={allocForm.amount}
                      onChange={(e) => setAllocForm({ ...allocForm, amount: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <input
                    required
                    placeholder="Target Region"
                    value={allocForm.region}
                    onChange={(e) => setAllocForm({ ...allocForm, region: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Project Purpose & Community Benefit"
                    value={allocForm.purpose}
                    onChange={(e) => setAllocForm({ ...allocForm, purpose: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                  />
                  <label className="flex items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={allocForm.public_visibility}
                      onChange={(e) =>
                        setAllocForm({ ...allocForm, public_visibility: e.target.checked })
                      }
                    />
                    Show on Public Transparency Portal (private contact info always hidden)
                  </label>
                  <button
                    disabled={busy}
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs hover:bg-amber-300 disabled:opacity-50"
                  >
                    Allocate Funds (DEMO)
                  </button>
                </form>
              </div>

              {/* Commitments List */}
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Active Commitments ({dashboard.commitments.length})
                </h2>
                {dashboard.commitments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {c.intended_category} — {c.target_region}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {c.organization_name} · <span className="font-mono">{c.id}</span> · Status:{" "}
                          <span className="text-cyan-300">{c.status}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-white">
                          {formatMoney(c.amount, c.currency)}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Received: {formatMoney(c.received_amount, c.currency)} · Released:{" "}
                          {formatMoney(c.released_amount, c.currency)}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-300">{c.funding_purpose}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <span>Release Conditions: {c.release_conditions}</span>
                      {c.received_amount < c.amount && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            handleRecordReceipt(c.id, c.amount - c.received_amount, c.currency)
                          }
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25"
                        >
                          Log Partner Receipt (DEMO)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RELEASE WORKFLOW */}
          {activeTab === "releases" && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <form
                onSubmit={handleCreateRelease}
                className="lg:col-span-2 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-white">Submit Fund Release Request</h2>
                <p className="text-[11px] text-zinc-400">
                  Every release requires manual review, officer approval, and partner escrow settlement.
                </p>
                <select
                  required
                  value={relForm.commitment_id}
                  onChange={(e) => setRelForm({ ...relForm, commitment_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                >
                  {dashboard.commitments.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} ({c.currency} — {formatMoney(c.received_amount - c.released_amount, c.currency)} received avail.)
                    </option>
                  ))}
                </select>
                <select
                  value={relForm.allocation_id}
                  onChange={(e) => setRelForm({ ...relForm, allocation_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                >
                  <option value="">Optional: Link to Allocated Project</option>
                  {dashboard.allocations
                    .filter((a) => !relForm.commitment_id || a.commitment_id === relForm.commitment_id)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.project_name} ({formatMoney(a.amount, a.currency)})
                      </option>
                    ))}
                </select>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Requested Amount"
                  value={relForm.amount}
                  onChange={(e) => setRelForm({ ...relForm, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <input
                  required
                  placeholder="Target Region"
                  value={relForm.region}
                  onChange={(e) => setRelForm({ ...relForm, region: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Emergency Need / Purpose of Release"
                  value={relForm.purpose}
                  onChange={(e) => setRelForm({ ...relForm, purpose: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <input
                  placeholder="Supporting Document Filename (e.g. Quote.pdf)"
                  value={relForm.supporting_document_name}
                  onChange={(e) =>
                    setRelForm({ ...relForm, supporting_document_name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white"
                />
                <button
                  disabled={busy}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 disabled:opacity-50"
                >
                  Submit Release Request
                </button>
              </form>

              <div className="lg:col-span-3 space-y-3">
                <h2 className="text-sm font-semibold text-white">
                  Release Requests &amp; Approvals ({dashboard.release_requests.length})
                </h2>
                {dashboard.release_requests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">{req.project_name}</div>
                        <div className="text-[11px] text-zinc-400">
                          {req.id} · {req.organization_name} · {req.region}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${releaseStatusBadge(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white">
                        {formatMoney(req.amount, req.currency)}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Partner: {req.partner_institution}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{req.purpose}</p>

                    {req.transaction_reference && (
                      <div className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 inline-block">
                        TXN Ref: {req.transaction_reference}
                      </div>
                    )}

                    {req.supporting_documents.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {req.supporting_documents.map((doc, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-zinc-300"
                          >
                            <FileText className="w-3 h-3 text-cyan-400" /> {doc.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Workflow Action Buttons */}
                    {req.status !== "RELEASED_BY_PARTNER" && req.status !== "REJECTED" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          disabled={busy}
                          onClick={() => handleReleaseAction(req.id, "REVIEW")}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-zinc-200"
                        >
                          Mark Under Review
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleReleaseAction(req.id, "APPROVE")}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] text-cyan-300"
                        >
                          Approve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleReleaseAction(req.id, "RELEASE")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] text-emerald-300"
                        >
                          Record Partner Release (DEMO)
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleReleaseAction(req.id, "REJECT")}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] text-rose-300"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {/* Approval Timeline */}
                    <div className="border-t border-white/[0.06] pt-2 space-y-1">
                      {req.approval_history.map((h, i) => (
                        <div key={i} className="text-[11px] text-zinc-400">
                          <span className="text-zinc-200 font-medium">{h.action}</span> · {h.actor} ({h.role}) ·{" "}
                          {new Date(h.timestamp).toLocaleString()}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AUDIT LOG */}
          {activeTab === "audit" && (
            <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] overflow-hidden">
              <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Traceable Financial Audit Log</h2>
                <span className="text-[11px] text-zinc-400">SHA-256 reference hashes (DEMO)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.03] text-zinc-400 text-[11px]">
                    <tr>
                      <th className="py-2.5 px-4">Time</th>
                      <th className="py-2.5 px-4">Action</th>
                      <th className="py-2.5 px-4">Actor &amp; Role</th>
                      <th className="py-2.5 px-4">Target</th>
                      <th className="py-2.5 px-4">Details</th>
                      <th className="py-2.5 px-4">Ref Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {dashboard.audit_log.map((entry) => (
                      <tr key={entry.id} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 whitespace-nowrap text-zinc-400">
                          {new Date(entry.timestamp).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-cyan-300 text-[11px]">
                          {entry.action}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-200">
                          {entry.actor}
                          <div className="text-[10px] text-zinc-500">{entry.role}</div>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-zinc-300 text-[11px]">
                          {entry.target_id}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-300 max-w-sm">{entry.details}</td>
                        <td className="py-2.5 px-4 font-mono text-[10px] text-zinc-500">
                          {entry.ref_hash}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PUBLIC TRANSPARENCY PORTAL */}
          {activeTab === "transparency" && transparency && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 p-4 text-xs text-zinc-300">
                <strong className="text-emerald-300">Public Transparency Portal:</strong>{" "}
                {transparency.privacy_note}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {transparency.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          {proj.disaster_category}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">{proj.status}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-white">{proj.project_name}</h3>
                      <p className="text-[11px] text-zinc-400">
                        {proj.organization_label} · {proj.region}
                      </p>
                      <p className="text-xs text-zinc-300">{proj.purpose}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">Allocated:</span>
                        <span className="text-white font-semibold">
                          {formatMoney(proj.allocated_amount, proj.currency)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">Released:</span>
                        <span className="text-emerald-300 font-semibold">
                          {formatMoney(proj.released_amount, proj.currency)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-zinc-400">
                          <span>Progress</span>
                          <span>{proj.progress_pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-cyan-400 rounded-full"
                            style={{ width: `${proj.progress_pct}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400 italic">{proj.impact_report}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
