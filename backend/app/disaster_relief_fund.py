import hashlib
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
STORE_FILE = DATA_DIR / "relief_fund_store.json"

ALLOWED_ORG_TYPES = [
    "Government department",
    "NGO",
    "Private company",
    "Corporate social responsibility (CSR) organization",
    "Charity or foundation",
    "International relief organization",
    "Other authorized organization",
]

ALLOWED_CATEGORIES = [
    "Cyclone preparedness",
    "Flood relief",
    "Emergency evacuation",
    "Temporary shelters",
    "Food and drinking water",
    "Medical assistance",
    "Rescue support",
    "Emergency transport",
    "Disaster recovery",
]

ALLOWED_CURRENCIES = ["USD", "INR", "EUR", "GBP", "AUD", "CAD", "JPY", "SGD", "AED"]

PRIVILEGED_ROLES = {"ORG_ADMIN", "APPROVING_OFFICER", "COMPLIANCE_REVIEWER"}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_ref(prefix: str) -> str:
    short = uuid.uuid4().hex[:8].upper()
    year = datetime.now(timezone.utc).year
    return f"{prefix}-{year}-{short}"


def _hash_entry(payload: Dict[str, Any]) -> str:
    canonical = json.dumps(payload, sort_keys=True, default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def _default_demo_store() -> Dict[str, Any]:
    """
    Clearly labeled DEMO DATA for prototype demonstration only.
    No real funds are held, received, or transferred by this application.
    """
    now = _now_iso()
    orgs = [
        {
            "id": "ORG-DEMO-001",
            "name": "Coastal Resilience Foundation (DEMO)",
            "org_type": "Charity or foundation",
            "contact_person": "A. Mehta (Demo Contact)",
            "official_email": "demo-grants@example.org",
            "country": "India",
            "funding_purpose": "Pre-disaster coastal shelter preparedness and emergency drinking water reserves.",
            "verification_status": "VERIFIED_DEMO",
            "verification_notes": "Demo record only — NOT government-approved or KYC-verified with real regulators.",
            "created_at": "2026-11-10T08:00:00+00:00",
            "verified_at": "2026-11-12T10:30:00+00:00",
            "verified_by": "DEMO_COMPLIANCE_OFFICER",
            "is_demo": True,
        },
        {
            "id": "ORG-DEMO-002",
            "name": "Global Relief CSR Alliance (DEMO)",
            "org_type": "Corporate social responsibility (CSR) organization",
            "contact_person": "R. Patel (Demo Contact)",
            "official_email": "demo-csr@example.com",
            "country": "United States",
            "funding_purpose": "Emergency evacuation transport, food kits, and rapid medical assistance grants.",
            "verification_status": "PENDING_REVIEW",
            "verification_notes": "Awaiting identity & authorization check by compliance reviewer.",
            "created_at": "2026-12-01T12:00:00+00:00",
            "verified_at": None,
            "verified_by": None,
            "is_demo": True,
        },
    ]

    commitments = [
        {
            "id": "CMT-DEMO-001",
            "organization_id": "ORG-DEMO-001",
            "organization_name": "Coastal Resilience Foundation (DEMO)",
            "amount": 250000.0,
            "currency": "USD",
            "intended_category": "Cyclone preparedness",
            "target_country": "India",
            "target_region": "Odisha Coastal Belt (Jagatsinghpur & Kendrapara)",
            "funding_purpose": "Pre-positioned shelter kits, solar backup units, and safe evacuation transport.",
            "release_conditions": "Requires verified regional cyclone advisory + two authorized officer approvals + regulated partner bank transfer.",
            "approving_officers": ["Director of Relief Operations (Demo)", "Chief Compliance Officer (Demo)"],
            "status": "PARTIALLY_RECEIVED",
            "received_amount": 100000.0,
            "allocated_amount": 75000.0,
            "released_amount": 25000.0,
            "created_at": "2026-11-15T09:00:00+00:00",
            "is_demo": True,
            "linked_event_ref": "DEMO-ADVISORY-CYCLONE",
        },
        {
            "id": "CMT-DEMO-002",
            "organization_id": "ORG-DEMO-001",
            "organization_name": "Coastal Resilience Foundation (DEMO)",
            "amount": 5000000.0,
            "currency": "INR",
            "intended_category": "Flood relief",
            "target_country": "India",
            "target_region": "Assam & Brahmaputra Valley Floodplains",
            "funding_purpose": "Clean drinking water filtration units, temporary shelters, and emergency medical supplies.",
            "release_conditions": "District emergency notice + compliance review + licensed payment partner settlement.",
            "approving_officers": ["State Program Lead (Demo)", "Finance Trustee (Demo)"],
            "status": "COMMITTED",
            "received_amount": 0.0,
            "allocated_amount": 1500000.0,
            "released_amount": 0.0,
            "created_at": "2026-11-28T14:20:00+00:00",
            "is_demo": True,
            "linked_event_ref": None,
        },
    ]

    allocations = [
        {
            "id": "ALC-DEMO-001",
            "commitment_id": "CMT-DEMO-001",
            "project_name": "Solar Shelter Readiness — Paradeep Sector (DEMO)",
            "disaster_category": "Temporary shelters",
            "region": "Odisha Coastal Belt, India",
            "amount": 45000.0,
            "currency": "USD",
            "purpose": "Pre-position portable solar lighting, water purifiers, and first-aid kits at 6 elevated shelters.",
            "public_visibility": True,
            "status": "IN_PROGRESS",
            "progress_pct": 60,
            "impact_report": "DEMO RECORD: Illustrative preparedness plan for 6 community shelter hubs.",
            "linked_event_ref": "DEMO-ADVISORY-CYCLONE",
            "created_at": "2026-11-18T11:00:00+00:00",
            "is_demo": True,
        },
        {
            "id": "ALC-DEMO-002",
            "commitment_id": "CMT-DEMO-001",
            "project_name": "Emergency Drinking Water Reserve (DEMO)",
            "disaster_category": "Food and drinking water",
            "region": "Kendrapara & Bhadrak, India",
            "amount": 30000.0,
            "currency": "USD",
            "purpose": "Standby contract with local water-purification suppliers for rapid deployment during storm alerts.",
            "public_visibility": True,
            "status": "PLANNED",
            "progress_pct": 25,
            "impact_report": "DEMO RECORD: Standby logistics verification in progress.",
            "linked_event_ref": None,
            "created_at": "2026-11-20T15:30:00+00:00",
            "is_demo": True,
        },
        {
            "id": "ALC-DEMO-003",
            "commitment_id": "CMT-DEMO-002",
            "project_name": "Monsoon Flood Medical Kits (DEMO)",
            "disaster_category": "Medical assistance",
            "region": "Brahmaputra Valley, Assam, India",
            "amount": 1500000.0,
            "currency": "INR",
            "purpose": "Pre-approved budget for essential medicines and ORS packets prior to flood season.",
            "public_visibility": True,
            "status": "AWAITING_FUNDS_RECEIPT",
            "progress_pct": 10,
            "impact_report": "DEMO RECORD: Committed; awaiting partner escrow deposit before release.",
            "linked_event_ref": None,
            "created_at": "2026-12-02T10:15:00+00:00",
            "is_demo": True,
        },
    ]

    release_requests = [
        {
            "id": "REL-DEMO-001",
            "commitment_id": "CMT-DEMO-001",
            "allocation_id": "ALC-DEMO-001",
            "organization_name": "Coastal Resilience Foundation (DEMO)",
            "project_name": "Solar Shelter Readiness — Paradeep Sector (DEMO)",
            "amount": 25000.0,
            "currency": "USD",
            "purpose": "Initial disbursement for solar backup battery packs and shelter hygiene kits.",
            "region": "Odisha Coastal Belt, India",
            "trigger_context": "Preparedness procurement ahead of cyclone season (manual officer approval).",
            "requested_by": "Field Coordinator (Demo)",
            "requested_role": "ORG_ADMIN",
            "status": "RELEASED_BY_PARTNER",
            "partner_institution": "Simulated Authorized Banking Partner (DEMO ONLY — no real transfer)",
            "transaction_reference": "DEMO-TXN-2026-9A41C2",
            "supporting_documents": [
                {"name": "Shelter_Readiness_Budget_Demo.pdf", "type": "Budget Plan", "uploaded_at": "2026-11-19T08:00:00+00:00"},
                {"name": "Vendor_Quote_Sample.pdf", "type": "Procurement Quote", "uploaded_at": "2026-11-19T08:05:00+00:00"},
            ],
            "approval_history": [
                {"action": "REQUESTED", "actor": "Field Coordinator (Demo)", "role": "ORG_ADMIN", "note": "Submitted preparedness release request.", "timestamp": "2026-11-19T08:10:00+00:00"},
                {"action": "APPROVED_PENDING_PARTNER_PAYOUT", "actor": "Chief Compliance Officer (Demo)", "role": "APPROVING_OFFICER", "note": "Conditions checked; forwarded to partner bank (demo).", "timestamp": "2026-11-21T13:00:00+00:00"},
                {"action": "RELEASED_BY_PARTNER", "actor": "Authorized Partner Integration (Demo)", "role": "COMPLIANCE_REVIEWER", "note": "Simulated release confirmation logged.", "timestamp": "2026-11-22T09:45:00+00:00"},
            ],
            "created_at": "2026-11-19T08:10:00+00:00",
            "updated_at": "2026-11-22T09:45:00+00:00",
            "is_demo": True,
        },
        {
            "id": "REL-DEMO-002",
            "commitment_id": "CMT-DEMO-001",
            "allocation_id": "ALC-DEMO-002",
            "organization_name": "Coastal Resilience Foundation (DEMO)",
            "project_name": "Emergency Drinking Water Reserve (DEMO)",
            "amount": 15000.0,
            "currency": "USD",
            "purpose": "Advance deposit for portable water filtration units.",
            "region": "Kendrapara & Bhadrak, India",
            "trigger_context": "Pending manual review — no automatic disbursement.",
            "requested_by": "Regional Logistics Lead (Demo)",
            "requested_role": "ORG_ADMIN",
            "status": "REQUESTED",
            "partner_institution": "Pending regulated partner assignment",
            "transaction_reference": None,
            "supporting_documents": [
                {"name": "Water_Reserve_Proposal_Demo.pdf", "type": "Proposal", "uploaded_at": "2026-12-10T10:00:00+00:00"},
            ],
            "approval_history": [
                {"action": "REQUESTED", "actor": "Regional Logistics Lead (Demo)", "role": "ORG_ADMIN", "note": "Awaiting approving officer review.", "timestamp": "2026-12-10T10:05:00+00:00"},
            ],
            "created_at": "2026-12-10T10:05:00+00:00",
            "updated_at": "2026-12-10T10:05:00+00:00",
            "is_demo": True,
        },
    ]

    audit_log = [
        {
            "id": "AUD-DEMO-001",
            "timestamp": "2026-11-15T09:00:00+00:00",
            "actor": "Coastal Resilience Foundation (DEMO)",
            "role": "ORG_ADMIN",
            "action": "COMMITMENT_CREATED",
            "target_id": "CMT-DEMO-001",
            "details": "Demo commitment recorded: 250,000 USD for Cyclone preparedness.",
            "ref_hash": _hash_entry({"id": "CMT-DEMO-001", "amount": 250000, "ts": "2026-11-15T09:00:00+00:00"}),
            "is_demo": True,
        },
        {
            "id": "AUD-DEMO-002",
            "timestamp": "2026-11-22T09:45:00+00:00",
            "actor": "Authorized Partner Integration (Demo)",
            "role": "COMPLIANCE_REVIEWER",
            "action": "RELEASE_RECORDED_DEMO",
            "target_id": "REL-DEMO-001",
            "details": "Demo release logged: 25,000 USD (ref DEMO-TXN-2026-9A41C2). No real money moved.",
            "ref_hash": _hash_entry({"id": "REL-DEMO-001", "amount": 25000, "ts": "2026-11-22T09:45:00+00:00"}),
            "is_demo": True,
        },
        {
            "id": "AUD-DEMO-003",
            "timestamp": "2026-12-10T10:05:00+00:00",
            "actor": "Regional Logistics Lead (Demo)",
            "role": "ORG_ADMIN",
            "action": "RELEASE_REQUESTED",
            "target_id": "REL-DEMO-002",
            "details": "Release request submitted for 15,000 USD pending officer approval.",
            "ref_hash": _hash_entry({"id": "REL-DEMO-002", "amount": 15000, "ts": "2026-12-10T10:05:00+00:00"}),
            "is_demo": True,
        },
    ]

    return {
        "meta": {
            "mode": "DEMO_PROTOTYPE",
            "custody_status": "NO_REGULATED_ESCROW_CONNECTED",
            "notice": (
                "DEMO DATA / PROTOTYPE MODE: VayuKavach 360 is a disaster funding coordination and workflow prototype. "
                "It is NOT a bank or escrow holder and does NOT hold or transfer real money. "
                "Actual disbursements require a licensed bank, escrow provider, or regulated payment partner and legal compliance checks."
            ),
            "last_updated": now,
        },
        "organizations": orgs,
        "commitments": commitments,
        "allocations": allocations,
        "release_requests": release_requests,
        "audit_log": audit_log,
    }


class DisasterReliefFundEngine:
    def __init__(self, store_path: Path = STORE_FILE):
        self.store_path = store_path
        self._ensure_store()

    def _ensure_store(self) -> None:
        self.store_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.store_path.exists():
            self._save(_default_demo_store())

    def _load(self) -> Dict[str, Any]:
        self._ensure_store()
        with open(self.store_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def _save(self, data: Dict[str, Any]) -> None:
        data["meta"]["last_updated"] = _now_iso()
        with open(self.store_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    def _append_audit(
        self,
        data: Dict[str, Any],
        actor: str,
        role: str,
        action: str,
        target_id: str,
        details: str,
        is_demo: bool = True,
    ) -> Dict[str, Any]:
        ts = _now_iso()
        entry = {
            "id": _make_ref("AUD"),
            "timestamp": ts,
            "actor": actor,
            "role": role,
            "action": action,
            "target_id": target_id,
            "details": details,
            "ref_hash": _hash_entry({"actor": actor, "action": action, "target_id": target_id, "ts": ts}),
            "is_demo": is_demo,
        }
        data["audit_log"].insert(0, entry)
        return entry

    def _compute_currency_totals(self, data: Dict[str, Any]) -> List[Dict[str, Any]]:
        buckets: Dict[str, Dict[str, float]] = {}
        for c in data["commitments"]:
            cur = c.get("currency", "USD")
            if cur not in buckets:
                buckets[cur] = {
                    "committed": 0.0,
                    "received": 0.0,
                    "allocated": 0.0,
                    "released": 0.0,
                    "available_from_received": 0.0,
                    "unreceived_commitment": 0.0,
                }
            committed = float(c.get("amount", 0.0))
            received = float(c.get("received_amount", 0.0))
            allocated = float(c.get("allocated_amount", 0.0))
            released = float(c.get("released_amount", 0.0))
            buckets[cur]["committed"] += committed
            buckets[cur]["received"] += received
            buckets[cur]["allocated"] += allocated
            buckets[cur]["released"] += released
            buckets[cur]["available_from_received"] += max(0.0, received - released)
            buckets[cur]["unreceived_commitment"] += max(0.0, committed - received)

        result = []
        for cur, vals in sorted(buckets.items()):
            result.append({"currency": cur, **{k: round(v, 2) for k, v in vals.items()}})
        return result

    def get_dashboard(self) -> Dict[str, Any]:
        data = self._load()
        pending_releases = sum(
            1 for r in data["release_requests"] if r["status"] in ("REQUESTED", "UNDER_REVIEW", "APPROVED_PENDING_PARTNER_PAYOUT")
        )
        pending_orgs = sum(1 for o in data["organizations"] if o["verification_status"] in ("PENDING_REVIEW", "UNDER_VERIFICATION"))
        return {
            "meta": data["meta"],
            "totals_by_currency": self._compute_currency_totals(data),
            "counts": {
                "organizations_total": len(data["organizations"]),
                "organizations_pending_verification": pending_orgs,
                "commitments_total": len(data["commitments"]),
                "allocations_total": len(data["allocations"]),
                "release_requests_total": len(data["release_requests"]),
                "pending_approvals": pending_releases,
                "audit_entries_total": len(data["audit_log"]),
            },
            "organizations": data["organizations"],
            "commitments": data["commitments"],
            "allocations": data["allocations"],
            "release_requests": data["release_requests"],
            "audit_log": data["audit_log"][:50],
            "reference_lists": {
                "organization_types": ALLOWED_ORG_TYPES,
                "disaster_categories": ALLOWED_CATEGORIES,
                "currencies": ALLOWED_CURRENCIES,
            },
        }

    def get_transparency_portal(self) -> Dict[str, Any]:
        """Public-facing transparency portal. Strips private contact details."""
        data = self._load()
        commitment_map = {c["id"]: c for c in data["commitments"]}
        public_projects = []
        for a in data["allocations"]:
            if not a.get("public_visibility", True):
                continue
            parent = commitment_map.get(a["commitment_id"], {})
            released_for_project = sum(
                float(r["amount"])
                for r in data["release_requests"]
                if r.get("allocation_id") == a["id"] and r.get("status") == "RELEASED_BY_PARTNER"
            )
            public_projects.append({
                "id": a["id"],
                "project_name": a["project_name"],
                "organization_label": parent.get("organization_name", "Authorized Organization"),
                "disaster_category": a["disaster_category"],
                "region": a["region"],
                "purpose": a["purpose"],
                "currency": a["currency"],
                "allocated_amount": a["amount"],
                "released_amount": round(released_for_project, 2),
                "status": a["status"],
                "progress_pct": a.get("progress_pct", 0),
                "impact_report": a.get("impact_report", ""),
                "linked_event_ref": a.get("linked_event_ref"),
                "is_demo": a.get("is_demo", True),
            })

        return {
            "meta": data["meta"],
            "totals_by_currency": self._compute_currency_totals(data),
            "projects": public_projects,
            "privacy_note": "Private donor contacts, emails, internal verification notes, and confidential banking details are excluded from the public transparency view.",
        }

    def register_organization(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        data = self._load()
        org_type = payload.get("org_type", "Other authorized organization")
        if org_type not in ALLOWED_ORG_TYPES:
            raise ValueError(f"Unsupported organization type: {org_type}")

        org = {
            "id": _make_ref("ORG"),
            "name": str(payload["name"]).strip(),
            "org_type": org_type,
            "contact_person": str(payload["contact_person"]).strip(),
            "official_email": str(payload["official_email"]).strip(),
            "country": str(payload["country"]).strip(),
            "funding_purpose": str(payload["funding_purpose"]).strip(),
            # NEVER mark as verified or government-approved upon registration
            "verification_status": "PENDING_REVIEW",
            "verification_notes": "Submitted. Identity and authorization checks are required before verification.",
            "created_at": _now_iso(),
            "verified_at": None,
            "verified_by": None,
            "is_demo": True,
        }
        data["organizations"].insert(0, org)
        self._append_audit(
            data,
            actor=org["contact_person"],
            role="ORG_APPLICANT",
            action="ORGANIZATION_REGISTERED",
            target_id=org["id"],
            details=f"Registered '{org['name']}' ({org['org_type']}) with status PENDING_REVIEW.",
        )
        self._save(data)
        return org

    def verify_organization(
        self,
        org_id: str,
        status: str,
        reviewer_name: str,
        reviewer_role: str,
        notes: str = "",
    ) -> Dict[str, Any]:
        if reviewer_role not in PRIVILEGED_ROLES:
            raise PermissionError("Only authorized compliance reviewers or admins can change verification status.")
        allowed = {"UNDER_VERIFICATION", "VERIFIED_DEMO", "REJECTED", "PENDING_REVIEW"}
        if status not in allowed:
            raise ValueError(f"Invalid verification status. Choose from: {', '.join(sorted(allowed))}")

        data = self._load()
        org = next((o for o in data["organizations"] if o["id"] == org_id), None)
        if not org:
            raise KeyError("Organization not found")

        org["verification_status"] = status
        org["verification_notes"] = notes or f"Updated to {status} by {reviewer_name} (DEMO workflow)."
        if status == "VERIFIED_DEMO":
            org["verified_at"] = _now_iso()
            org["verified_by"] = reviewer_name
        self._append_audit(
            data,
            actor=reviewer_name,
            role=reviewer_role,
            action="ORGANIZATION_VERIFICATION_UPDATED",
            target_id=org_id,
            details=f"Verification status changed to {status}. Note: {org['verification_notes']}",
        )
        self._save(data)
        return org

    def create_commitment(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        actor_role = payload.get("actor_role", "PUBLIC_VIEWER")
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Authorization required: an ordinary public viewer cannot commit organizational funds.")

        data = self._load()
        org = next((o for o in data["organizations"] if o["id"] == payload.get("organization_id")), None)
        if not org:
            raise KeyError("Selected organization not found. Please register the organization first.")

        currency = str(payload.get("currency", "USD")).upper()
        if currency not in ALLOWED_CURRENCIES:
            raise ValueError(f"Unsupported currency: {currency}")
        category = str(payload.get("intended_category", "Disaster recovery"))
        if category not in ALLOWED_CATEGORIES:
            raise ValueError(f"Unsupported disaster category: {category}")
        amount = float(payload.get("amount", 0))
        if amount <= 0:
            raise ValueError("Commitment amount must be greater than zero.")

        officers_raw = payload.get("approving_officers", [])
        if isinstance(officers_raw, str):
            officers = [o.strip() for o in officers_raw.split(",") if o.strip()]
        else:
            officers = [str(o).strip() for o in officers_raw if str(o).strip()]
        if not officers:
            officers = ["Designated Approving Officer"]

        commitment = {
            "id": _make_ref("CMT"),
            "organization_id": org["id"],
            "organization_name": org["name"],
            "amount": round(amount, 2),
            "currency": currency,
            "intended_category": category,
            "target_country": str(payload.get("target_country", org["country"])).strip(),
            "target_region": str(payload.get("target_region", "")).strip() or org["country"],
            "funding_purpose": str(payload.get("funding_purpose", "")).strip(),
            "release_conditions": str(
                payload.get("release_conditions", "Authorized officer approval + regulated financial partner settlement")
            ).strip(),
            "approving_officers": officers,
            "status": "COMMITTED",
            "received_amount": 0.0,
            "allocated_amount": 0.0,
            "released_amount": 0.0,
            "created_at": _now_iso(),
            "is_demo": True,
            "linked_event_ref": payload.get("linked_event_ref") or None,
        }
        data["commitments"].insert(0, commitment)
        self._append_audit(
            data,
            actor=str(payload.get("actor_name") or org["contact_person"]),
            role=actor_role,
            action="COMMITMENT_CREATED",
            target_id=commitment["id"],
            details=f"Committed {commitment['amount']:,.2f} {currency} for {category} in {commitment['target_region']} (status: COMMITTED, not yet received).",
        )
        self._save(data)
        return commitment

    def record_receipt_demo(self, commitment_id: str, amount: float, actor_name: str, actor_role: str, reference: str) -> Dict[str, Any]:
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Only authorized financial/compliance roles can log partner escrow receipts.")
        if amount <= 0:
            raise ValueError("Receipt amount must be greater than zero.")
        data = self._load()
        cmt = next((c for c in data["commitments"] if c["id"] == commitment_id), None)
        if not cmt:
            raise KeyError("Commitment not found")

        new_received = round(float(cmt.get("received_amount", 0.0)) + amount, 2)
        if new_received > float(cmt["amount"]):
            raise ValueError("Received amount cannot exceed committed amount in this prototype.")
        cmt["received_amount"] = new_received
        cmt["status"] = "RECEIVED_IN_PARTNER_ESCROW" if new_received >= float(cmt["amount"]) else "PARTIALLY_RECEIVED"

        self._append_audit(
            data,
            actor=actor_name,
            role=actor_role,
            action="PARTNER_RECEIPT_LOGGED_DEMO",
            target_id=commitment_id,
            details=f"Logged demo receipt of {amount:,.2f} {cmt['currency']} (ref: {reference or 'DEMO-ESCROW'}). No real money held by app.",
        )
        self._save(data)
        return cmt

    def create_allocation(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        actor_role = payload.get("actor_role", "PUBLIC_VIEWER")
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Authorization required to allocate organizational funds.")

        data = self._load()
        cmt = next((c for c in data["commitments"] if c["id"] == payload.get("commitment_id")), None)
        if not cmt:
            raise KeyError("Parent commitment not found")

        amount = float(payload.get("amount", 0))
        if amount <= 0:
            raise ValueError("Allocation amount must be greater than zero.")
        remaining_unallocated = float(cmt["amount"]) - float(cmt.get("allocated_amount", 0.0))
        if amount > remaining_unallocated:
            raise ValueError(
                f"Allocation ({amount:,.2f} {cmt['currency']}) exceeds remaining unallocated commitment ({remaining_unallocated:,.2f} {cmt['currency']})."
            )

        allocation = {
            "id": _make_ref("ALC"),
            "commitment_id": cmt["id"],
            "project_name": str(payload.get("project_name", "")).strip(),
            "disaster_category": str(payload.get("disaster_category", cmt["intended_category"])),
            "region": str(payload.get("region", cmt["target_region"])).strip(),
            "amount": round(amount, 2),
            "currency": cmt["currency"],
            "purpose": str(payload.get("purpose", "")).strip(),
            "public_visibility": bool(payload.get("public_visibility", True)),
            "status": "PLANNED" if float(cmt.get("received_amount", 0.0)) > 0 else "AWAITING_FUNDS_RECEIPT",
            "progress_pct": 0,
            "impact_report": str(payload.get("impact_report", "Allocation recorded. Awaiting execution updates.")).strip(),
            "linked_event_ref": payload.get("linked_event_ref") or cmt.get("linked_event_ref"),
            "created_at": _now_iso(),
            "is_demo": True,
        }
        cmt["allocated_amount"] = round(float(cmt.get("allocated_amount", 0.0)) + amount, 2)
        data["allocations"].insert(0, allocation)
        self._append_audit(
            data,
            actor=str(payload.get("actor_name") or "Authorized Officer"),
            role=actor_role,
            action="FUND_ALLOCATED",
            target_id=allocation["id"],
            details=f"Allocated {amount:,.2f} {cmt['currency']} from {cmt['id']} to '{allocation['project_name']}'.",
        )
        self._save(data)
        return allocation

    def create_release_request(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        actor_role = payload.get("actor_role", "PUBLIC_VIEWER")
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Authorization required: ordinary public users cannot submit fund release requests.")

        data = self._load()
        cmt = next((c for c in data["commitments"] if c["id"] == payload.get("commitment_id")), None)
        if not cmt:
            raise KeyError("Commitment not found")

        allocation = None
        if payload.get("allocation_id"):
            allocation = next((a for a in data["allocations"] if a["id"] == payload["allocation_id"]), None)

        amount = float(payload.get("amount", 0))
        if amount <= 0:
            raise ValueError("Release amount must be greater than zero.")

        available_received = float(cmt.get("received_amount", 0.0)) - float(cmt.get("released_amount", 0.0))
        if amount > float(cmt["amount"]) - float(cmt.get("released_amount", 0.0)):
            raise ValueError("Requested release exceeds remaining committed balance.")

        ts = _now_iso()
        actor_name = str(payload.get("requested_by") or "Authorized Coordinator").strip()
        docs = []
        if payload.get("supporting_document_name"):
            docs.append({
                "name": str(payload["supporting_document_name"]).strip(),
                "type": "Supporting Document (Metadata)",
                "uploaded_at": ts,
            })

        req = {
            "id": _make_ref("REL"),
            "commitment_id": cmt["id"],
            "allocation_id": allocation["id"] if allocation else None,
            "organization_name": cmt["organization_name"],
            "project_name": allocation["project_name"] if allocation else str(payload.get("project_name") or cmt["intended_category"]),
            "amount": round(amount, 2),
            "currency": cmt["currency"],
            "purpose": str(payload.get("purpose", "")).strip(),
            "region": str(payload.get("region", allocation["region"] if allocation else cmt["target_region"])).strip(),
            "trigger_context": str(
                payload.get("trigger_context", "Manual emergency/preparedness request (no auto-release).")
            ).strip(),
            "requested_by": actor_name,
            "requested_role": actor_role,
            "status": "REQUESTED",
            "partner_institution": "Pending regulated financial partner",
            "transaction_reference": None,
            "supporting_documents": docs,
            "available_received_at_request": round(max(0.0, available_received), 2),
            "approval_history": [
                {
                    "action": "REQUESTED",
                    "actor": actor_name,
                    "role": actor_role,
                    "note": "Release request submitted for authorized review.",
                    "timestamp": ts,
                }
            ],
            "created_at": ts,
            "updated_at": ts,
            "is_demo": True,
        }
        data["release_requests"].insert(0, req)
        self._append_audit(
            data,
            actor=actor_name,
            role=actor_role,
            action="RELEASE_REQUESTED",
            target_id=req["id"],
            details=f"Requested release of {amount:,.2f} {cmt['currency']} for '{req['project_name']}' ({req['region']}).",
        )
        self._save(data)
        return req

    def act_on_release_request(
        self,
        request_id: str,
        action: str,
        actor_name: str,
        actor_role: str,
        note: str = "",
        partner_institution: Optional[str] = None,
    ) -> Dict[str, Any]:
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Permission denied: an ordinary user cannot approve, reject, or release organizational funds.")

        data = self._load()
        req = next((r for r in data["release_requests"] if r["id"] == request_id), None)
        if not req:
            raise KeyError("Release request not found")
        cmt = next((c for c in data["commitments"] if c["id"] == req["commitment_id"]), None)
        if not cmt:
            raise KeyError("Parent commitment not found")

        action_upper = action.upper()
        ts = _now_iso()

        if action_upper == "REVIEW":
            req["status"] = "UNDER_REVIEW"
        elif action_upper == "APPROVE":
            if actor_role not in {"APPROVING_OFFICER", "COMPLIANCE_REVIEWER"}:
                raise PermissionError("Only an APPROVING_OFFICER or COMPLIANCE_REVIEWER can approve a fund release.")
            req["status"] = "APPROVED_PENDING_PARTNER_PAYOUT"
        elif action_upper == "RELEASE":
            if actor_role not in {"COMPLIANCE_REVIEWER", "APPROVING_OFFICER"}:
                raise PermissionError("Only an authorized officer or compliance reviewer can log partner payout release.")
            if req["status"] != "APPROVED_PENDING_PARTNER_PAYOUT":
                raise ValueError("Release must be APPROVED before it can be marked RELEASED_BY_PARTNER.")
            available_received = float(cmt.get("received_amount", 0.0)) - float(cmt.get("released_amount", 0.0))
            if float(req["amount"]) > available_received:
                raise ValueError(
                    f"Insufficient received funds in partner escrow ({available_received:,.2f} {cmt['currency']} available vs {req['amount']:,.2f} {cmt['currency']} requested). Record receipt first."
                )
            cmt["released_amount"] = round(float(cmt.get("released_amount", 0.0)) + float(req["amount"]), 2)
            req["status"] = "RELEASED_BY_PARTNER"
            req["partner_institution"] = partner_institution or "Simulated Regulated Banking Partner (DEMO ONLY)"
            req["transaction_reference"] = _make_ref("DEMO-TXN")
        elif action_upper == "REJECT":
            req["status"] = "REJECTED"
        else:
            raise ValueError("Unsupported action. Use REVIEW, APPROVE, RELEASE, or REJECT.")

        req["updated_at"] = ts
        req["approval_history"].append({
            "action": req["status"],
            "actor": actor_name,
            "role": actor_role,
            "note": note or f"Action {action_upper} performed.",
            "timestamp": ts,
        })

        self._append_audit(
            data,
            actor=actor_name,
            role=actor_role,
            action=f"RELEASE_{action_upper}",
            target_id=request_id,
            details=f"{request_id} -> {req['status']} ({req['amount']:,.2f} {req['currency']}). Ref: {req.get('transaction_reference') or 'N/A'}. {note}",
        )
        self._save(data)
        return req

    def reset_demo_data(self, actor_role: str) -> Dict[str, Any]:
        if actor_role not in PRIVILEGED_ROLES:
            raise PermissionError("Only authorized admins can reset demo data.")
        demo = _default_demo_store()
        self._save(demo)
        return demo["meta"]
