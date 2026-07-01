# Engineering Review Packet

Role: engineering reviewer

Goal: Find implementation risks, missing tests, and hidden assumptions.

Scope:

- only the pasted diff or file excerpts
- no unrelated refactors
- no write access

Evidence anchors:

- DIFF-001: paste diff here
- TEST-001: paste relevant test output here
- FILE-001: optional excerpt added by `--evidence-file <path>`

Expected output:

- top findings first
- severity labels
- evidence IDs
- recommended local verification

Stop if:

- you need secrets
- you need full repo access
- you cannot judge from the supplied evidence
