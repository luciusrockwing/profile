# SPECTER OSINT Workflow Integration Reference

Use this guide when translating Phase 0–6 `osint` skill findings into SPECTER target dossiers (`data/targets.json` and `/api/profiles`) alongside scored markdown reports.

## 1. Zero-Blob & OPSEC Law (Mandatory)

1. **HTTP/HTTPS Avatar URLs Only**: `avatarUrl` must be an empty/omitted value or a direct `http://` / `https://` image URL.
2. **No Base64 / No Local Binary Downloads**: Never download avatar images onto the server filesystem, and never embed `data:image/...;base64,...` strings in `avatarUrl`, `notes`, `handles`, or any JSON field.
3. **1 MB Payload Ceiling**: `data/targets.json` is capped at `1048576` bytes (`MAX_DATABASE_BYTES`). Keep `notes` concise and structured; place exhaustive raw transcripts or multi-page scrapes in `/tmp/` or companion markdown files outside `data/targets.json`.
4. **Client-Side Referrer Stripping**: SPECTER renders `avatarUrl` directly in the analyst browser with `referrerPolicy="no-referrer"`.

## 2. Confidence Grade -> SPECTER Verification Mapping

| Upstream Grade | Meaning | SPECTER `verified` Slot | Required Citation Format |
| --- | --- | --- | --- |
| **A (Confirmed)** | 2+ independent sources, official/verified profile, or direct internal intel | `verified` | Include `[Grade A]` + sources in `handle.notes` |
| **B (Probable)** | 1 credible source (LinkedIn, official media, company site) | `verified` | Include `[Grade B]` + source in `handle.notes` |
| **C (Inferred)** | Indirect evidence (geotag, message timing, connection graph) | `suspected` | Include `[Grade C]` + inference basis in `handle.notes` |
| **D (Unverified)** | Single uncorroborated mention | Omit or `suspected` / `impersonator` | Only add if tracking disambiguation/impersonation; mark `[Grade D]` |

## 3. Dossier Schema Mapping (`OsintTarget`)

| Upstream OSINT Output | SPECTER Field | Notes & Normalization Rules |
| --- | --- | --- |
| Target alias / primary handle | `alias` | Required, max 160 chars |
| Confirmed full legal name | `realName` | Only if Grade A or B |
| Entity type | `category` | `individual \| company \| syndicate \| asset \| unknown` |
| Investigation posture | `status` | `active \| surveillance \| monitored \| flagged \| cold \| archived` |
| Urgency / risk | `priority` | `critical \| high \| medium \| low` |
| Profile photo URL | `avatarUrl` | Direct `http://` or `https://` URL only |
| Primary company / umbrella | `organization` | Current primary affiliation |
| Current city / country | `location` | Grade A/B confirmed jurisdiction |
| Career employers & shells | `companies[]` | Each unique string generates a company bridge node in the Entity Graph |
| Syndicates, clubs, communities | `groups[]` | Each unique string generates a group node in the Entity Graph |
| Classifier labels | `tags[]` | Lowercase `#`-prefixed (e.g., `#osint`, `#mbti-intj`, `#depth-8`) |
| Social, chat, web, crypto, contact | `handles[]` | Uses SPECTER platform enum (`twitter`, `telegram`, `github`, `linkedin`, `instagram`, `tiktok`, `reddit`, `discord`, `youtube`, `facebook`, `mastodon`, `darkweb`, `website`, `email`, `phone`, `crypto_btc`, `crypto_eth`, `crypto_xmr`, `custom`) |
| Career history & key milestones | `timeline[]` | `{ date, event, source }` — include Grade tag in `source` or `event` |
| Associates, co-founders, aliases | `relationships[]` | Link valid existing SPECTER `targetId` values (`collaborator`, `member_of`, `operates`, `aliases_as`, `parent_company_of`, `shared_infrastructure`, `reported_associate`) |
| Psychoprofile + Summary + Grades | `notes` | Structured summary: executive brief, MBTI/Big Five with evidence, communication delta, key values, contradictions, entry points, and Depth Score |

## 4. Sync Workflow Commands

1. **Check existing SPECTER dossiers first (Phase 1.5)**:
   ```bash
   node skills/osint/scripts/specter-sync.mjs --lookup "<Name or Handle>"
   ```
2. **Validate payload before persistence (dry run)**:
   ```bash
   node skills/osint/scripts/specter-sync.mjs --input /tmp/osint-target.json --dry-run
   ```
3. **Sync to SPECTER (live API `/api/profiles` with `--offline` atomic JSON fallback)**:
   ```bash
   node skills/osint/scripts/specter-sync.mjs --input /tmp/osint-target.json --merge
   ```
4. **Verify workspace integrity**:
   ```bash
   npx tsx --test lib/osint-engine.test.ts
   ```
