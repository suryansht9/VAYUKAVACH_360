export type FundRole =
  | "PUBLIC_VIEWER"
  | "ORG_ADMIN"
  | "APPROVING_OFFICER"
  | "COMPLIANCE_REVIEWER";

export interface CurrencyTotals {
  currency: string;
  committed: number;
  received: number;
  allocated: number;
  released: number;
  available_from_received: number;
  unreceived_commitment: number;
}

export interface ReliefOrganization {
  id: string;
  name: string;
  org_type: string;
  contact_person: string;
  official_email: string;
  country: string;
  funding_purpose: string;
  verification_status: "PENDING_REVIEW" | "UNDER_VERIFICATION" | "VERIFIED_DEMO" | "REJECTED";
  verification_notes: string;
  created_at: string;
  verified_at: string | null;
  verified_by: string | null;
  is_demo: boolean;
}

export interface FundCommitment {
  id: string;
  organization_id: string;
  organization_name: string;
  amount: number;
  currency: string;
  intended_category: string;
  target_country: string;
  target_region: string;
  funding_purpose: string;
  release_conditions: string;
  approving_officers: string[];
  status: string;
  received_amount: number;
  allocated_amount: number;
  released_amount: number;
  created_at: string;
  is_demo: boolean;
  linked_event_ref?: string | null;
}

export interface FundAllocation {
  id: string;
  commitment_id: string;
  project_name: string;
  disaster_category: string;
  region: string;
  amount: number;
  currency: string;
  purpose: string;
  public_visibility: boolean;
  status: string;
  progress_pct: number;
  impact_report: string;
  linked_event_ref?: string | null;
  created_at: string;
  is_demo: boolean;
}

export interface ApprovalEvent {
  action: string;
  actor: string;
  role: string;
  note: string;
  timestamp: string;
}

export interface SupportingDoc {
  name: string;
  type: string;
  uploaded_at: string;
}

export interface ReleaseRequest {
  id: string;
  commitment_id: string;
  allocation_id?: string | null;
  organization_name: string;
  project_name: string;
  amount: number;
  currency: string;
  purpose: string;
  region: string;
  trigger_context: string;
  requested_by: string;
  requested_role: string;
  status:
    | "REQUESTED"
    | "UNDER_REVIEW"
    | "APPROVED_PENDING_PARTNER_PAYOUT"
    | "RELEASED_BY_PARTNER"
    | "REJECTED";
  partner_institution: string;
  transaction_reference: string | null;
  supporting_documents: SupportingDoc[];
  approval_history: ApprovalEvent[];
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  target_id: string;
  details: string;
  ref_hash: string;
  is_demo: boolean;
}

export interface ReliefFundDashboard {
  meta: {
    mode: string;
    custody_status: string;
    notice: string;
    last_updated: string;
  };
  totals_by_currency: CurrencyTotals[];
  counts: {
    organizations_total: number;
    organizations_pending_verification: number;
    commitments_total: number;
    allocations_total: number;
    release_requests_total: number;
    pending_approvals: number;
    audit_entries_total: number;
  };
  organizations: ReliefOrganization[];
  commitments: FundCommitment[];
  allocations: FundAllocation[];
  release_requests: ReleaseRequest[];
  audit_log: AuditLogEntry[];
  reference_lists: {
    organization_types: string[];
    disaster_categories: string[];
    currencies: string[];
  };
}

export interface PublicTransparencyProject {
  id: string;
  project_name: string;
  organization_label: string;
  disaster_category: string;
  region: string;
  purpose: string;
  currency: string;
  allocated_amount: number;
  released_amount: number;
  status: string;
  progress_pct: number;
  impact_report: string;
  linked_event_ref?: string | null;
  is_demo: boolean;
}

export interface TransparencyPortalData {
  meta: ReliefFundDashboard["meta"];
  totals_by_currency: CurrencyTotals[];
  projects: PublicTransparencyProject[];
  privacy_note: string;
}

function getApiBase(): string {
  let url = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
  url = url.trim().replace(/\/+$/, "");
  if (!url.endsWith("/api/v1")) {
    url = `${url}/api/v1`;
  }
  return url;
}

const BASE = () => `${getApiBase()}/relief-fund`;

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    throw new Error(json?.detail || `Request failed (${res.status})`);
  }
  return json as T;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString()} ${currency}`;
  }
}

export const reliefFundApi = {
  getDashboard: () => requestJson<ReliefFundDashboard>("/dashboard"),
  getTransparency: () => requestJson<TransparencyPortalData>("/transparency"),
  registerOrganization: (payload: {
    name: string;
    org_type: string;
    contact_person: string;
    official_email: string;
    country: string;
    funding_purpose: string;
  }) =>
    requestJson<ReliefOrganization>("/organizations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  verifyOrganization: (
    orgId: string,
    payload: { status: string; reviewer_name: string; reviewer_role: FundRole; notes?: string }
  ) =>
    requestJson<ReliefOrganization>(`/organizations/${encodeURIComponent(orgId)}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createCommitment: (payload: {
    organization_id: string;
    amount: number;
    currency: string;
    intended_category: string;
    target_country: string;
    target_region: string;
    funding_purpose: string;
    release_conditions: string;
    approving_officers: string;
    linked_event_ref?: string;
    actor_name: string;
    actor_role: FundRole;
  }) =>
    requestJson<FundCommitment>("/commitments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  recordReceipt: (
    commitmentId: string,
    payload: { amount: number; actor_name: string; actor_role: FundRole; reference: string }
  ) =>
    requestJson<FundCommitment>(`/commitments/${encodeURIComponent(commitmentId)}/receipt`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createAllocation: (payload: {
    commitment_id: string;
    project_name: string;
    disaster_category: string;
    region: string;
    amount: number;
    purpose: string;
    public_visibility: boolean;
    linked_event_ref?: string;
    actor_name: string;
    actor_role: FundRole;
  }) =>
    requestJson<FundAllocation>("/allocations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createReleaseRequest: (payload: {
    commitment_id: string;
    allocation_id?: string;
    amount: number;
    purpose: string;
    region: string;
    trigger_context: string;
    supporting_document_name?: string;
    requested_by: string;
    actor_role: FundRole;
  }) =>
    requestJson<ReleaseRequest>("/release-requests", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  actOnRelease: (
    requestId: string,
    payload: {
      action: "REVIEW" | "APPROVE" | "RELEASE" | "REJECT";
      actor_name: string;
      actor_role: FundRole;
      note?: string;
      partner_institution?: string;
    }
  ) =>
    requestJson<ReleaseRequest>(`/release-requests/${encodeURIComponent(requestId)}/action`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  resetDemo: (actorRole: FundRole) =>
    requestJson("/reset-demo", {
      method: "POST",
      body: JSON.stringify({ actor_role: actorRole }),
    }),
};
