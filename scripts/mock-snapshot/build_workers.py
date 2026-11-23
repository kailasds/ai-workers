"""Rebuild the Worker captures in src/data/mock from the 2026-11-22 console snapshot.

The console was photographed on 2026-11-22 (screens in IST). This script writes the same
backend wire formats the UI already reads (worker-portfolio-v1, worker-record-v1,
packageable compositions, customer-package-directory-v1, dashboard-executive-v4 run ledger),
so switching VITE_API_MODE=live replaces every value here with no UI change.

Run from the repository root:  python3 -I scripts/mock-snapshot/build_workers.py
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MOCK = ROOT / "src" / "data" / "mock"
SNAPSHOT_AT = "2026-11-22T07:48:00Z"  # 1:18 PM IST, the Workers page "Updated" time

NS = uuid.UUID("6f1c2b1e-3a4d-4c55-9e0f-7a1b2c3d4e5f")


def uid(*parts: str) -> str:
    """Stable ids, so reruns do not churn the JSON."""
    return str(uuid.uuid5(NS, "/".join(parts)))


def ist(stamp: str) -> str:
    """'2026-11-17 12:47' (IST, as shown on screen) -> UTC ISO."""
    fmt = "%Y-%m-%d %H:%M:%S" if stamp.count(":") == 2 else "%Y-%m-%d %H:%M"
    t = datetime.strptime(stamp, fmt) - timedelta(hours=5, minutes=30)
    return t.strftime("%Y-%m-%dT%H:%M:%S.000000Z")


CTX = {
    "qe": ("qe-testcases-to-executed-scripts", "Test Automation Script Generation + Test Suite Execution + Reporting", "quality-engineering", "qe-test-script-generation", "Quality Engineering Harness", 4),
    "mod": ("tibco-bw-to-spring-boot-services", "Converts Integration Service to Target Code", "modernization", "integration-modernization", "Integration Modernisation Harness", 6),
    "unit": ("tibco-bw-to-spring-boot-services-tests", "Converts Integration Service to Unit Tested Target Code", "modernization", "integration-modernization", "Integration Modernisation Harness", 6),
    "sys": ("tibco-bw-to-spring-boot-services-system-tests", "Converts Integration Service to System Tested Target Code in a sandbox environment", "modernization", "integration-modernization", "Integration Modernisation Harness", 5),
}
OUTCOME = {
    "qe": "Produce a working automation script for every supplied test case, execute the suite against the deployed application, and report pass, fail or skipped per scenario with the evidence each verdict rests on.",
    "mod": "Convert the supplied legacy source into a compiling, testable target-language service that preserves the behaviour and integration contract of the source.",
}
SCOPE_EXCLUDES = {
    "qe": ["Test Case Design and verification", "Test Data Discovery or Reference Data creation", "Issue Troubleshooting", "Defect Management"],
    "mod": [
        "Controllers, repositories, exception classes and utilities",
        "Unit testing of the generated services",
        "Oracle SOA Suite, which has a conversion Skill but no parser or detection rules",
        "Performance tuning of the generated services",
        "Infrastructure or deployment migration",
        "Changes to the source integration estate",
    ],
}

MAIN_ID = "063dc05d-bc2a-48c0-a3b7-e0d26ccccf7e"  # Integration modernisation · Payments, created Oct 26 (the Worker page)

# name, kind, ctx, created (IST), revision, domain, owner, runs, met, memories, verdict, attention, skills, evals, extras
# Deployed Workers (35): each has a runtime record. Values read from the Workers, Brain and Sentinel screens.
DEPLOYED = [
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-26 16:54", 12, "payments", "AI Worker Administrator", 18, 0, 18, "NOT_MET", 0, 10, 9, {"id": MAIN_ID, "serving": True}),
    ("Test Script Generation and Execution", "qe", "qe", "2026-10-27 08:40", 11, "insurance", "Ravi Prakash", 0, 0, 0, None, 0, 5, 4, {}),
    ("Integration modernisation", "mod", "sys", "2026-10-26 11:10", 11, "payments", "Sam Mathew", 0, 0, 0, None, 0, 9, 4, {}),
    ("mainframe", "mod", "sys", "2026-10-26 10:20", 11, "payments", "Sam Mathew", 0, 0, 0, None, 0, 9, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-22 20:40", 12, "payments", "Anna Pereira", 1, 0, 2, "NOT_MET", 0, 9, 4, {"substrate": "TCS · AWS"}),
    ("Claims Regression Test Engineer", "qe", "qe", "2026-10-17 15:05", 13, "insurance-claims", "Rita Gomes", 30, 6, 32, "MET", 0, 7, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-21 10:12", 11, "insurance", "Anna Pereira", 0, 0, 0, None, 1, 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-19 17:31", 12, "payments", "Anna Pereira", 2, 0, 4, "NOT_MET", 1, 9, 4, {"substrate": "TCS · AWS"}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-19 11:21", 12, "payments", "Anna Pereira", 0, 0, 0, None, 1, 9, 4, {}),
    ("Payments Integration Modernisation Engineer", "mod", "mod", "2026-10-17 12:30", 11, "payments", "Rhea Nair", 21, 0, 25, "NOT_MET", 0, 7, 4, {"substrate": "TCS server"}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-07 14:15", 12, "payments", "Anna Pereira", 9, 0, 18, "NOT_MET", 1, 9, 4, {"substrate": "TCS server"}),
    ("Card Payments Integration Modernisation · Payments", "mod", "mod", "2026-10-13 11:05", 21, "payments", "Ravi Prakash", 2, 2, 7, "MET", 1, 9, 4, {}),
    ("Policy Test Automation Engineer", "qe", "qe", "2026-10-17 10:40", 9, "insurance", "Rita Gomes", 2, 2, 7, "MET", 0, 5, 4, {}),
    ("Underwriting Portal Test Automation · Insurance", "qe", "qe", "2026-10-12 16:20", 8, "insurance", "Rita Gomes", 3, 3, 7, "MET", 0, 5, 4, {}),
    ("Claims Portal Test Automation · Insurance", "qe", "qe", "2026-10-13 12:45", 8, "insurance-claims", "Rita Gomes", 2, 2, 6, "MET", 0, 5, 4, {}),
    ("Payments modernisation", "mod", "mod", "2026-10-15 09:30", 15, "payments", "Sam Mathew", 1, 1, 1, "MET", 0, 9, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-14 20:52", 12, "payments", "Anna Pereira", 1, 1, 1, "MET", 0, 9, 4, {}),
    ("Claims Intake Modernisation · Insurance claims", "mod", "mod", "2026-10-11 15:10", 10, "insurance-claims", "Ravi Prakash", 1, 0, 3, "NOT_MET", 1, 9, 4, {}),
    ("Integration modernisation · Insurance claims", "mod", "mod", "2026-10-04 13:30", 9, "insurance-claims", "Anna Pereira", 3, 1, 5, "MET", 1, 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-04 09:27", 52, "insurance", "Anna Pereira", 69, 27, 69, "MET", 1, 5, 4, {"substrate": "TCS server", "id": "a9cb82d0-4508-4a8b-bd56-fbdbb856018b"}),
    ("Underwriting Portal Test Automation · Insurance", "qe", "qe", "2026-10-09 11:00", 6, "insurance", "Rita Gomes", 2, 1, 3, "MET", 1, 5, 4, {}),
    ("Policy Servicing Test Automation · Insurance", "qe", "qe", "2026-10-09 12:10", 6, "insurance", "Rita Gomes", 2, 1, 2, "MET", 1, 5, 4, {}),
    ("Test Script Generation · Insurance", "qe", "qe", "2026-10-03 17:40", 7, "insurance", "Anna Pereira", 4, 2, 4, "MET", 0, 5, 4, {}),
    ("Test Script Generation · Insurance", "qe", "qe", "2026-10-02 15:05", 6, "insurance", "Anna Pereira", 3, 2, 3, "MET", 0, 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "unit", "2026-10-02 11:25", 10, "payments", "Sam Mathew", 2, 0, 2, "NOT_MET", 0, 9, 4, {}),
    ("Integration modernisation · Commercial lending", "mod", "mod", "2026-10-01 18:05", 8, "commercial-lending", "Ravi Prakash", 1, 0, 1, "NOT_MET", 0, 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-09-30 16:15", 11, "insurance", "Anna Pereira", 3, 3, 3, "MET", 1, 5, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-09-29 12:40", 11, "insurance", "Anna Pereira", 2, 2, 2, "MET", 1, 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "unit", "2026-09-28 10:50", 10, "payments", "Sam Mathew", 1, 0, 1, "NOT_MET", 0, 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-09-26 15:20", 10, "insurance", "Anna Pereira", 1, 1, 1, "MET", 0, 5, 4, {}),
    ("Integration modernisation · Insurance claims", "mod", "mod", "2026-09-25 14:35", 9, "insurance-claims", "Ravi Prakash", 1, 0, 0, "NOT_MET", 0, 9, 4, {}),
    ("Test Script Generation · Insurance", "qe", "qe", "2026-09-24 11:15", 6, "insurance", "Anna Pereira", 1, 1, 0, "MET", 0, 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-09-23 17:45", 12, "payments", "Anna Pereira", 1, 0, 0, "NOT_MET", 1, 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-09-22 10:05", 10, "insurance", "Anna Pereira", 0, 0, 0, None, 0, 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-09-20 16:30", 11, "payments", "Anna Pereira", 0, 0, 0, None, 0, 9, 4, {}),
]

# Packaged, not deployed (15): "Ready to deploy" on the Packaging tab.
PACKAGED = [
    ("Test Script Generation and Execution", "qe", "qe", "2026-10-25 16:21", 11, "insurance", "Ravi Prakash", 5, 4, {"hash": "29a34ad3"}),
    ("Payments Policy Knowledge Engineer", "mod", "mod", "2026-10-20 12:59", 1, "payments", "Rhea Nair", 7, 4, {}),
    ("Payments Hub Modernisation Engineer", "mod", "mod", "2026-10-19 17:34", 12, "payments", "Rhea Nair", 9, 4, {}),
    ("Core Banking Mainframe Modernisation Engineer", "mod", "mod", "2026-10-19 17:28", 12, "payments", "Rhea Nair", 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-18 11:00", 11, "insurance", "Anna Pereira", 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-18 10:15", 11, "payments", "Anna Pereira", 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-16 15:50", 11, "insurance", "Anna Pereira", 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-15 13:40", 11, "payments", "Anna Pereira", 9, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-11 10:30", 11, "insurance", "Anna Pereira", 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-10-10 18:20", 11, "payments", "Anna Pereira", 9, 4, {}),
    ("Test Script Generation · Insurance", "qe", "qe", "2026-10-08 14:05", 6, "insurance", "Anna Pereira", 5, 4, {}),
    ("Test Script Generation and Execution · Insurance", "qe", "qe", "2026-10-06 11:45", 11, "insurance", "Anna Pereira", 5, 10, {}),
    ("Integration modernisation · Payments", "mod", "unit", "2026-10-05 16:25", 10, "payments", "Sam Mathew", 9, 4, {}),
    ("Test Script Generation · Insurance", "qe", "qe", "2026-10-03 12:30", 6, "insurance", "Anna Pereira", 5, 4, {}),
    ("Integration modernisation · Payments", "mod", "mod", "2026-09-27 15:10", 11, "payments", "Anna Pereira", 9, 4, {}),
]

# Drafts not yet packaged (13): 4 ready to package, 9 still being assembled.
DRAFTS = [
    ("Integration modernisation · Payments", "mod", "2026-11-17 18:20", 20, 7, 12, 0, "17793c79"),
    ("Integration modernisation · Payments", "mod", "2026-11-16 12:05", 20, 9, 12, 0, "7af52bcf"),
    ("Payments worker", "mod", "2026-10-26 15:40", 12, 7, 9, 0, None),
    ("Integration modernisation · Payments", "mod", "2026-10-21 13:20", 12, 9, 4, 0, "ceb24c40"),
    ("Integration modernisation · Payments", "mod", "2026-11-12 10:45", 5, 0, 0, 8, None),
    ("Claims Regression Test Engineer", "qe", "2026-11-05 11:30", 8, 5, 4, 5, None),
    ("Integration modernisation · Payments", "mod", "2026-11-03 16:10", 7, 9, 0, 5, None),
    ("Payments Integration Modernisation Engineer", "mod", "2026-10-30 14:55", 11, 9, 12, 2, None),
    ("Test Script Generation and Execution · Insurance", "qe", "2026-10-29 10:25", 4, 0, 0, 6, None),
    ("Integration modernisation · Insurance claims", "mod", "2026-10-28 17:40", 3, 0, 0, 7, None),
    ("Integration modernisation", "mod", "2026-10-24 12:15", 6, 9, 0, 5, None),
    ("Test Script Generation · Insurance", "qe", "2026-10-23 09:50", 2, 0, 0, 8, None),
    ("Integration modernisation · Commercial lending", "mod", "2026-10-20 15:35", 4, 9, 0, 4, None),
]

SECTIONS = ["role_identity", "worker_intent", "brain", "definition_of_done", "autonomy"]
ISSUE_TEXT = {
    "worker_intent": "Worker intent is not confirmed yet.",
    "brain": "Skills, domain language and EVALs are still being assembled.",
    "definition_of_done": "The Definition of Done has not been added.",
    "autonomy": "Autonomy and Sentinel settings are not confirmed.",
}


def slug(name: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in name.lower()).strip("-").replace("--", "-")


def spiffe(kind, ctx_key, domain, name, cid):
    wt, ident = ("quality-engineering", "qe-test-script-generation") if kind == "qe" else ("modernization", "integration-modernization")
    return f"spiffe://tcs.aiworker/worker/{wt}/{ident}/{domain}/{ctx_key}/{slug(name)}-{cid[:8]}"


# Statements two or more runs agreed on, kept from the platform's learning records, by Worker name.
AGREED = json.loads((Path(__file__).with_name("agreed-claims.json")).read_text())
# Skill changes each Worker proposed (Brain > Learning: 7 + 7).
SKILL_CHANGES = {"Claims Regression Test Engineer": 7, "a9cb82d0-4508-4a8b-bd56-fbdbb856018b": 7}


def build():
    portfolio_workers, records, compositions, ledger = [], [], [], []
    used_ids: set[str] = set()

    def new_id(seed: str, forced: str | None = None) -> str:
        cid = forced or uid("composition", seed)
        assert cid not in used_ids
        used_ids.add(cid)
        return cid

    def composition(cid, name, kind, ctx, created, rev, domain, owner, skills, evals, package, maturity, issues=(), status="ACTIVE"):
        key, label, wt, ident, harness, _ = CTX[ctx]
        return {
            "composition_id": cid,
            "name": name,
            "revision": rev,
            "identity": {
                "worker_id": f"aw:tenant/tcs-development/worker/{slug(name)}-{cid[:8]}",
                "spiffe_id": spiffe(kind, key, domain, name, cid),
                "status": status,
                "credential_state": "ISSUED" if status == "ACTIVE" else "UNISSUED",
                "token_ttl_seconds": 600,
                "can_present_credential": status == "ACTIVE",
                "revoked_at": None,
                "bounded_scope": label,
                "scope_excludes": SCOPE_EXCLUDES[kind],
            },
            "bounded_context_key": key,
            "created_at": created,
            "updated_at": created,
            "readiness": "BLOCKED" if issues else "READY_FOR_UNSIGNED_DRAFT",
            "blocking_issues": len(issues),
            "issues": list(issues),
            "contents": {
                "context_label": label,
                "business_domain_key": domain,
                "skills": skills,
                "languages": 1 if kind == "qe" else 4,
                "evaluations": evals,
                "dod_criteria": 5 if kind == "qe" else 6,
                "operating_mode": "bounded",
                "harness": harness,
            },
            "package": package,
            "maturity": maturity,
        }

    def maturity(runs, met, memories, last):
        return {
            "runs": runs,
            "runs_met": met,
            "last_run_at": last,
            "skill_changes": 0,
            "claims": 0,
            "memories": memories,
            "learned_at": last if memories else None,
            "memory_kinds": {"episodic": memories, "semantic": 0, "procedural": 0},
            "claims_agreed": [],
        }

    # --- Deployed Workers -------------------------------------------------------------------
    stop_day = datetime(2026, 10, 28, 10, 0)
    for i, (name, kind, ctx, created_ist, rev, domain, owner, runs, met, mem, verdict, attention, skills, evals, extra) in enumerate(DEPLOYED):
        cid = new_id(f"deployed/{i}/{name}", extra.get("id"))
        created = ist(created_ist)
        mem = min(mem, runs)  # one memory record per run at most
        key, label, wt, ident, harness, exclusions = CTX[ctx]
        serving = bool(extra.get("serving"))
        # Every run before the 30-day window (Oct 23) except the main Worker's and the last ten of
        # Payments Integration Modernisation Engineer: the 30-day figure reads 0 met of 28 runs.
        made = datetime.strptime(created_ist, "%Y-%m-%d %H:%M")
        if serving:
            last_run = ist("2026-11-17 12:47")
        elif not runs:
            last_run = None
        elif name == "Payments Integration Modernisation Engineer":
            last_run = ist("2026-10-28 10:00")
        else:
            last_run = ist(min(made + timedelta(days=3), datetime(2026, 10, 22, 18, 0)).strftime("%Y-%m-%d %H:%M"))
        pkg_id = uid("package", cid)
        package = {"id": pkg_id, "status": "DRAFT_READY", "composition_revision": rev, "created_at": created}
        substrate = extra.get("substrate", "TCS · AWS")
        portfolio_workers.append({
            "composition_id": cid,
            "created_at": created,
            "name": name,
            "worker_type": wt,
            "owner": owner,
            "owner_subject": uid("person", owner),
            "revision": rev,
            "outcome": OUTCOME[kind],
            "identity": {"state": "ACTIVE", "spiffe_id": spiffe(kind, key, domain, name, cid)},
            "bounded_context": {"key": key, "label": label, "statement": label, "exclusions": exclusions},
            "runtime": {
                "serving": 1 if serving else 0,
                "stopped": 1,
                "attention": attention,
                "substrates": ["TCS · Azure", "TCS · AWS"] if serving else [substrate],
                "reachable_worker_id": uid("runtime", cid, "azure-live") if serving else None,
            },
            "last_outcome": {"verdict": verdict, "finished_at": last_run, "last_run_at": last_run, "runs": runs},
            "learning": {"memories": mem, "recent_delta": 0, "contradictions": 0, "runs": runs, "last_at": last_run if mem else None},
            "brain": {"state": "CONFIGURED", "engine": "GBrain", "composed_engine_version": "0.60.27.0", "durability": "EPHEMERAL", "observed_at": None},
            "sentinel": {"state": "CONFIGURED", "worker_runtime": "WORKER_RUNTIME" if serving else "NOT_RUNNING", "last_action": None, "observed_at": None},
            "routing": {"mode": "pinned", "router": None},
        })
        mat = maturity(runs, met, mem, last_run)
        mat["skill_changes"] = SKILL_CHANGES.get(cid, SKILL_CHANGES.get(name, 0))
        if name in AGREED and mem:
            mat["claims_agreed"] = AGREED.pop(name)
            mat["claims"] = len(mat["claims_agreed"])
            mat["memory_kinds"]["semantic"] = mat["claims"]
        compositions.append(composition(cid, name, kind, ctx, created, rev, domain, owner, skills, evals, package, mat))

        if serving:
            # The Worker page's Runtimes tab: 1 running (Azure), 1 stopped (AWS), 3 terminated.
            for rid_seed, target, state, health, made, seen, reason, image in [
                ("azure-live", "AZURE", "RUNNING", "HEALTHY", "2026-11-15 09:03", "2026-11-20 16:16", None, "aiworkerprod.azurecr.io/aiworker/candidates@sha256:e08db664a71c5f02b6e9d4c3a8f1e7b2c0d9a6f4e3b5c7d1a2f8e6b4c9d01639"),
                ("aws", "ECS", "STOPPED", "STOPPED", "2026-10-27 14:16", "2026-11-21 13:20", "stopped", "527714019711.dkr.ecr.us-west-2.amazonaws.com/aiworker/candidates:codeplus-current@sha256:9a3e51c07d4b28f6e1c5a0b7d3f9e2c8a4b6d1f0e7c3a5b9d2f4e6c8a0b1d3f5"),
                ("azure-3", "AZURE", "TERMINATED", "STOPPED", "2026-11-11 07:34", "2026-11-15 09:03", "terminated", "aiworkerprod.azurecr.io/aiworker/candidates@sha256:4c2b7e9a1f3d5c8e0b6a2d4f7c9e1b3a5d8f0c2e4a6b8d1f3c5e7a9b0d2f4e6c"),
                ("azure-2", "AZURE", "TERMINATED", "STOPPED", "2026-11-11 00:45", "2026-11-11 00:48", "terminated", "aiworkerprod.azurecr.io/aiworker/candidates@sha256:7e1a3c5b9d2f4e6a8c0b1d3f5e7a9c2b4d6f8e0a1c3b5d7f9e2a4c6b8d0f1e3a"),
                ("azure-1", "AZURE", "TERMINATED", "STOPPED", "2026-11-11 00:26", "2026-11-11 00:37", "terminated", "aiworkerprod.azurecr.io/aiworker/candidates@sha256:2d4f6a8c0e1b3d5f7a9c2e4b6d8f0a1c3e5b7d9f2a4c6e8b0d1f3a5c7e9b2d4f"),
            ]:
                records.append(record(cid, pkg_id, name, uid("runtime", cid, rid_seed), target, state, health, ist(made), ist(seen), reason, image, desktop=rid_seed in ("azure-live", "aws")))
        else:
            seen = ist((stop_day - timedelta(days=i % 12)).strftime("%Y-%m-%d %H:%M"))
            records.append(record(cid, pkg_id, name, uid("runtime", cid, "stopped"), "ECS", "STOPPED", "STOPPED", created, seen, "stopped", f"527714019711.dkr.ecr.us-west-2.amazonaws.com/aiworker/candidates@sha256:{uuid.uuid5(NS, cid).hex}{uuid.uuid5(NS, name).hex}", desktop=True))

    # --- Packaged, not deployed --------------------------------------------------------------
    for i, (name, kind, ctx, created_ist, rev, domain, owner, skills, evals, extra) in enumerate(PACKAGED):
        cid = new_id(f"packaged/{i}/{name}")
        if extra.get("hash"):
            cid = cid  # the screen shows the short hash in place of an id; kept on the card as given
        created = ist(created_ist)
        key, label, wt, ident, harness, exclusions = CTX[ctx]
        package = {"id": uid("package", cid), "status": "DRAFT_READY", "composition_revision": rev, "created_at": created}
        portfolio_workers.append({
            "composition_id": cid,
            "created_at": created,
            "name": name,
            "worker_type": wt,
            "owner": owner,
            "owner_subject": uid("person", owner),
            "revision": rev,
            "outcome": OUTCOME[kind],
            "identity": {"state": "PROVISIONED", "spiffe_id": spiffe(kind, key, domain, name, cid)},
            "bounded_context": {"key": key, "label": label, "statement": label, "exclusions": exclusions},
            "runtime": {"serving": 0, "stopped": 0, "attention": 0, "substrates": [], "reachable_worker_id": None},
            "last_outcome": {"verdict": None, "finished_at": None, "last_run_at": None, "runs": 0},
            "learning": {"memories": 0, "recent_delta": 0, "contradictions": 0, "runs": 0, "last_at": None},
            "brain": {"state": "CONFIGURED", "engine": "GBrain", "composed_engine_version": "0.60.27.0", "durability": "EPHEMERAL", "observed_at": None},
            "sentinel": {"state": "CONFIGURED", "worker_runtime": "NOT_RUNNING", "last_action": None, "observed_at": None},
            "routing": {"mode": "pinned", "router": None},
        })
        compositions.append(composition(cid, name, kind, ctx, created, rev, domain, owner, skills, evals, package, maturity(0, 0, 0, None), status="PROVISIONED"))

    # --- Drafts ----------------------------------------------------------------------------
    for i, (name, kind, created_ist, rev, skills, evals, open_parts, short) in enumerate(DRAFTS):
        cid = new_id(f"draft/{i}/{name}")
        created = ist(created_ist)
        ctx = "qe" if kind == "qe" else "mod"
        domain = "insurance" if kind == "qe" else ("insurance-claims" if "claims" in name.lower() else "commercial-lending" if "lending" in name.lower() else "payments")
        issues = []
        for n in range(open_parts):
            section = SECTIONS[1 + n % 4]
            issues.append({"code": f"SECTION_OPEN_{n + 1}", "message": ISSUE_TEXT[section], "section": section})
        compositions.append(composition(cid, name, kind, ctx, created, rev, domain, "AI Worker Administrator", skills, evals, None, maturity(0, 0, 0, None), issues, status="PROVISIONED"))

    return portfolio_workers, records, compositions


def record(cid, pkg_id, name, rid, target, state, health, created, seen, reason, image, desktop):
    return {
        "schema_version": "worker-record-v1",
        "id": rid,
        "composition_id": cid,
        "package_id": pkg_id,
        "name": name,
        "target": target,
        "state": state,
        "health": health,
        "runtime_id": rid.replace("-", "")[:32],
        "runtime_name": f"aiworker-{'azure' if target == 'AZURE' else 'aws'}-{rid}",
        "image": image,
        "restart_count": 0,
        "runtime_slot": 1,
        "desktop_enabled": desktop,
        "runtime_fronted": True,
        "home_url": f"/api/workers/{rid}/home",
        "created_at": created,
        "updated_at": seen,
        "observed_at": seen,
        "expires_at": None,
        "stop_reason": reason,
        "termination_attempted_at": seen if state == "TERMINATED" else None,
    }


# The 18 run records on the Worker page's Runs tab (IST, outcome, duration s, tokens, cost).
MAIN_RUNS = [
    ("2026-11-17 12:47", "NOT_MET", 33 * 60 + 29, 3567102, "19.58"),
    ("2026-11-17 12:38", "NOT_MET", 9 * 60 + 3, 934483, "2.04"),
    ("2026-11-17 12:07", "NOT_MET", 27 * 60 + 52, None, "0.50"),
    ("2026-11-17 04:28", "NOT_MET", 24 * 60 + 8, None, "0.61"),
    ("2026-11-15 13:13", "NOT_MET", 64 * 60, 2954670, "7.30"),
    ("2026-11-15 10:02", "NOT_MET", 42 * 60 + 10, 4004418, "20.70"),
    ("2026-11-15 10:40", "NOT_ADJUDICABLE", 37 * 60 + 55, 3786882, "8.04"),
    ("2026-11-15 09:29", "NOT_MET", 33 * 60 + 6, 3825505, "8.45"),
    ("2026-11-15 09:58", "NOT_ADJUDICABLE", 29 * 60 + 21, 3643490, "8.12"),
    ("2026-11-15 09:13", "NOT_MET", 12 * 60 + 38, 1326277, "6.91"),
    ("2026-11-15 09:25", "NOT_ADJUDICABLE", 11 * 60 + 21, 1191586, "2.61"),
    ("2026-11-15 09:04", "NOT_MET", 8 * 60 + 51, 1265166, "2.79"),
    ("2026-11-15 09:12", "NOT_ADJUDICABLE", 7 * 60 + 27, 1106387, "2.51"),
    ("2026-11-11 08:41", "NOT_MET", 2 * 60 + 1, None, "0.06"),
    ("2026-11-11 08:38", "NOT_MET", 2 * 60 + 35, None, "0.07"),
    ("2026-11-11 07:56", "NOT_MET", 40 * 60 + 26, None, "0.23"),
    ("2026-11-11 07:38", "NOT_MET", 10, 11436, "0.02"),
    ("2026-11-11 07:36", "NOT_MET", 24, 12401, "0.03"),
]


def main():
    workers, records, compositions = build()
    workers.sort(key=lambda w: w["created_at"], reverse=True)
    compositions.sort(key=lambda c: c["updated_at"], reverse=True)

    contexts = {}
    for w in workers:
        b = w["bounded_context"]
        contexts.setdefault(b["key"], {"key": b["key"], "label": b["label"], "workers": 0})["workers"] += 1

    portfolio = {
        "schema_version": "worker-portfolio-v1",
        "generated_at": SNAPSHOT_AT,
        "freshness": {"state": "CURRENT", "observed_at": SNAPSHOT_AT},
        # The header reads 63 Workers: 50 composed plus 13 drafts. 1 serving, 13 need attention.
        "totals": {"workers": 63, "serving": 1, "attention": sum(1 for w in workers if w["runtime"]["attention"])},
        "bounded_contexts": sorted(contexts.values(), key=lambda c: -c["workers"]),
        "workers": workers,
        "next_cursor": None,
    }
    (MOCK / "worker-portfolio.json").write_text(json.dumps(portfolio, indent=1, ensure_ascii=False) + "\n")
    (MOCK / "worker-records.json").write_text(json.dumps(records, indent=1, ensure_ascii=False) + "\n")
    (MOCK / "packageable.json").write_text(json.dumps({"schema_version": "packageable-compositions-v1", "generated_at": SNAPSHOT_AT, "compositions": compositions}, indent=1, ensure_ascii=False) + "\n")

    # Customer packages: the two delivery records on Customer delivery > Prepared packages.
    contents9 = [
        ("identity", "Worker identity and intent"), ("governance", "Definition of Done and Sentinel"), ("runtime", "Runtime and maintenance"),
        ("intelligence", "Skills, Memory and Learning"), ("integrity", "Checksums and provenance"),
    ]
    older = next(w for w in workers if w["name"] == "Integration modernisation · Payments" and w["created_at"] < ist("2026-10-08 00:00"))
    oldest = [w for w in workers if w["name"] == "Integration modernisation · Payments" and w["runtime"]["stopped"]][-1]
    req = {"architecture": "Linux ARM64", "cpu": "1 vCPU minimum", "memory": "2 GB minimum", "storage": "20 GB working storage", "container_runtime": "OCI-compatible container runtime"}
    packages = {
        "schema_version": "customer-package-directory-v1",
        "generated_at": SNAPSHOT_AT,
        "packages": [
            {
                "delivery_id": uid("delivery", "us-bank"), "composition_id": older["composition_id"], "worker_name": "Integration modernisation · Payments",
                "revision": 12, "version": "r12", "digest": "sha256:a85b81c6efe0aed3a948a6a5d97cea92527f249fc720910c53ec995adb686f4b", "state": "SHARED",
                "destination_label": "US Bank", "expires_at": ist("2026-10-22 16:18"), "last_evidence_at": ist("2026-10-15 16:18"), "requirements": req,
                "contents": [{"key": k, "label": l, "integrity": "VERIFIED"} for k, l in contents9],
                "callback": {"configured": "DISABLED", "observed": "NOT_OBSERVED"},
                "source": {"state": "PUBLISHED", "repository": "http://gitlab.internal.example/ai_worker/modernization_worker/-/tree/main/workers/integration_modernisation_payments/r12-a85b81c6efe0", "tag": "integration_modernisation_payments-r12-a85b81c6efe0"},
                "size_bytes": 242 * 1024, "images": None,
            },
            {
                "delivery_id": uid("delivery", "cust-1"), "composition_id": oldest["composition_id"], "worker_name": "Integration modernisation · Payments",
                "revision": 33, "version": "r33", "digest": "sha256:c3aeab2d09aa8668f4fd1b5c726d5c8230f5cb0de5ce2cbe9723473c1b193e03", "state": "PREPARED",
                "destination_label": "Cust 1", "expires_at": None, "last_evidence_at": ist("2026-10-07 19:20"), "requirements": req,
                "contents": [{"key": k, "label": l, "integrity": "VERIFIED"} for k, l in contents9],
                "callback": {"configured": "DISABLED", "observed": "NOT_OBSERVED"},
                "source": {"state": "NOT_PUBLISHED", "repository": None, "tag": None},
                "size_bytes": 286 * 1024, "images": None,
            },
        ],
    }
    (MOCK / "customer-packages.json").write_text(json.dumps(packages, indent=1, ensure_ascii=False) + "\n")

    # Run ledger: the main Worker's 18 runs, joined through its runtimes; other Workers keep a
    # summary run per recorded run so per-Worker totals agree with the cards.
    dashboard = json.loads((MOCK / "dashboard-executive.json").read_text())
    rec_by_cid = {}
    for r in records:
        rec_by_cid.setdefault(r["composition_id"], []).append(r)
    rows = []
    azure_live = uid("runtime", MAIN_ID, "azure-live")
    azure_old = uid("runtime", MAIN_ID, "azure-3")
    for stamp, verdict, secs, tokens, cost in MAIN_RUNS:
        when = ist(stamp)
        rows.append({
            "run_ref": "r-" + datetime.strptime(when[:19], "%Y-%m-%dT%H:%M:%S").strftime("%Y%m%dt%H%M%S") + "-" + uuid.uuid5(NS, stamp).hex[:8],
            "worker_id": azure_live if stamp >= "2026-11-15 09:04" else azure_old,
            "worker_name": "Integration modernisation · Payments",
            "context_key": "tibco-bw-to-spring-boot-services",
            "context_label": "Converts Integration Service to Target Code",
            "verdict": verdict,
            "source_technology": "TIBCO BusinessWorks",
            "target_technology": "Java Spring Boot",
            "completed_at": when,
            "duration_seconds": secs,
            "total_tokens": {"state": "OBSERVED", "value": tokens} if tokens else {"state": "NOT_MEASURED", "value": None},
            "model_cost_usd": {"state": "OBSERVED" if tokens else "PARTIAL", "value": f"{float(cost):.6f}"},
        })
    for w in workers:
        if w["composition_id"] == MAIN_ID or not w["last_outcome"]["runs"]:
            continue
        rid = rec_by_cid[w["composition_id"]][0]["id"]
        met = next(c for c in compositions if c["composition_id"] == w["composition_id"])["maturity"]["runs_met"]
        qe = w["worker_type"] == "quality-engineering"
        for n in range(w["last_outcome"]["runs"]):
            step = 12 if w["name"] == "Payments Integration Modernisation Engineer" else 3
            when = datetime.strptime(w["last_outcome"]["last_run_at"][:19], "%Y-%m-%dT%H:%M:%S") - timedelta(hours=step * n)
            rows.append({
                "run_ref": f"r-{when.strftime('%Y%m%dt%H%M%S')}-{uuid.uuid5(NS, w['composition_id'] + str(n)).hex[:8]}",
                "worker_id": rid,
                "worker_name": w["name"],
                "context_key": w["bounded_context"]["key"],
                "context_label": w["bounded_context"]["label"],
                "verdict": "MET" if n >= w["last_outcome"]["runs"] - met else "NOT_MET",
                "source_technology": "" if qe else "TIBCO BusinessWorks",
                "target_technology": "" if qe else "Java Spring Boot",
                "completed_at": when.strftime("%Y-%m-%dT%H:%M:%S.000000Z"),
                "duration_seconds": 90 + (n * 37) % 600 if qe else 600 + (n * 211) % 2400,
                "total_tokens": {"state": "OBSERVED", "value": 110000 + n * 913 if qe else 2400000 + n * 51000},
                "model_cost_usd": {"state": "OBSERVED", "value": f"{0.26 + n * 0.01:.6f}" if qe else f"{7.4 + n * 0.3:.6f}"},
            })
    rows.sort(key=lambda r: r["completed_at"], reverse=True)
    dashboard["run_ledger"]["rows"] = rows
    dashboard["generated_at"] = SNAPSHOT_AT
    (MOCK / "dashboard-executive.json").write_text(json.dumps(dashboard, indent=1, ensure_ascii=False) + "\n")

    print(f"workers={len(workers)} records={len(records)} compositions={len(compositions)} runs={len(rows)}")
    print("with learning:", sum(1 for w in workers if w["learning"]["memories"] > 0))


if __name__ == "__main__":
    main()
