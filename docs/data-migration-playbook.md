# Data Migration Playbook

## Scope

This MVP migration tool is limited to the API migration module and supports pilot imports for:

- active accounts
- active contacts linked to pilot accounts
- valid leads from the last 12 months linked to pilot accounts
- key opportunity summaries

Out of scope for this version:

- external CRM connectors
- bi-directional sync
- mutation of existing account/contact/lead/opportunity business services
- durable storage beyond the running API process

## Endpoint

`POST /migration/imports`

Supported modes:

- `dry-run`
- `commit`
- `rollback`

## Request Shape

```json
{
  "mode": "dry-run",
  "ownerDirectory": ["ae_001", "sdr_001"],
  "files": {
    "accountsCsv": "Account Name,Domain,Owner,Status\nAcme,acme.example.com,ae_001,active",
    "contactsCsv": "Full Name,Email,Account Name,Status\nLi Wei,li@acme.example.com,Acme,active",
    "leadsCsv": "First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid\nLi,Wei,li@acme.example.com,Acme,sdr_001,MQL,72,lead-1,true",
    "opportunitiesCsv": "Opportunity Name,Account Name,Owner,Stage,Amount,Close Date,Key Summary\nExpansion,Acme,ae_001,DISCOVERY,120000,2026-09-30,Priority pilot deal"
  }
}
```

Rollback request:

```json
{
  "mode": "rollback",
  "targetRunId": "previous-commit-run-id"
}
```

## CSV Mapping

The importer performs header alias mapping instead of requiring one exact template.

Supported examples:

- account name: `Account Name`, `Name`, `Company Name`
- owner: `Owner`, `Owner ID`, `Account Owner`
- company reference: `Account Name`, `Company`, `Company Name`
- opportunity stage: `Stage`, `Opportunity Stage`
- fingerprint: `Source Fingerprint`, `Fingerprint`
- lead created date: `Created Date`, `Created At`, `Lead Created Date`

The response echoes the resolved mapping under `mappings` so reviewers can verify how each CSV was interpreted before a commit.

## Prevalidation Rules

### Accounts

- only `active` accounts are eligible
- duplicate account names are blocking
- missing owner is blocking
- owner not found in `ownerDirectory` is blocking

### Contacts

- only `active` contacts are eligible
- contact must link to an account already committed or staged in the same run

### Leads

- only valid leads from the last 12 months are eligible
- rows marked `Valid=false` or `Lead Status=DISCARDED` are skipped
- rows with a parseable `Created Date` older than 12 months are skipped
- rows without a created-date column are accepted for legacy exports that cannot provide the field
- missing owner is blocking
- owner not found in `ownerDirectory` is blocking
- company must link to an account already committed or staged in the same run

### Opportunity summaries

- stage must be one of `QUALIFIED`, `DISCOVERY`, `PROPOSAL`, `NEGOTIATION`, `WON`, `LOST`
- missing owner is blocking
- owner not found in `ownerDirectory` is blocking
- account must link to an account already committed or staged in the same run

## Response Interpretation

Important fields:

- `status`: `READY`, `BLOCKED`, `COMMITTED`, or `ROLLED_BACK`
- `applied`: whether data was written
- `summary`: per-entity received, eligible, skipped, created, duplicates, and manual review counts
- `manualReview`: structured blocking or warning issues
- `runId`: batch identifier for audit and rollback

Blocking issues prevent commit. The main expected manual-review codes in this MVP are:

- `DUPLICATE_ACCOUNT`
- `OWNER_MISSING`
- `OWNER_UNKNOWN`
- `ACCOUNT_NOT_FOUND`
- `INVALID_STAGE`

## Pilot Tenant Runbook

1. Confirm pilot tenant ID, owner roster, and frozen funnel stage mapping with RevOps.
2. Prepare four CSV exports: accounts, contacts, leads, opportunities.
3. Restrict the pilot slice to active accounts currently owned by the validated pilot owner list.
4. Filter lead exports to valid historical leads from the last 12 months when the CRM can do that upstream.
5. Build an `ownerDirectory` array from the pilot reps and managers.
6. Call `POST /migration/imports` with `mode=dry-run`.
7. Review `mappings` first to confirm header inference is correct.
8. Review `summary` to confirm inactive accounts/contacts, invalid leads, and old leads were skipped as expected.
9. Triage every `manualReview` item, especially `DUPLICATE_ACCOUNT`, `OWNER_MISSING`, and `INVALID_STAGE`.
10. Fix source CSV rows for blocking issues.
11. Repeat `dry-run` until the response returns `status=READY`.
12. Execute `mode=commit` with the same CSV payload.
13. Save the returned `runId`, request payload checksum, operator, and timestamp in the pilot checklist and deployment notes.
14. Spot-check created totals against the dry-run summary.
15. Ask Sales/RevOps pilot owners to review sample Account 360, lead, and opportunity records before enabling users.

## Risks

- This MVP stores committed pilot data in process memory only. Restarting the API clears committed pilot imports and batch history.
- Rollback is conservative. It only removes records created by one committed run in the migration module store.
- Rollback does not restore or reconcile any manual merge decisions outside the migration module.
- Duplicate detection is currently strongest for accounts. Contact and lead duplicate resolution is intentionally deferred.
- CSV aliasing is flexible but not exhaustive. Teams should confirm `mappings` on every pilot run.

## Rollback Strategy

The rollback design is intentionally narrow:

- only committed runs can be rolled back
- each rollback targets exactly one prior `runId`
- rollback deletes records created by that run from the migration module store
- rollback does not attempt field-level restoration because this MVP does not update existing committed records

This means rollback is safe only because the MVP commit path is append-only inside the migration store. If future versions support updates or external writes, rollback must move to a journaled strategy before broader rollout.

## Rollback Steps

1. Pause pilot user enablement and stop any downstream manual cleanup work.
2. Locate the committed import `runId` saved during the pilot runbook.
3. Call `POST /migration/imports` with `{"mode":"rollback","targetRunId":"<runId>"}`.
4. Confirm the response returns `status=ROLLED_BACK` and `summary.overall.rolledBackRecords` matches the committed created-record count.
5. Save the rollback response with the original run notes.
6. Rerun `mode=dry-run` after fixing the CSV source or field mapping issue.
7. Do not reuse a rolled-back `runId`; perform a new commit run after the dry-run is clean.
