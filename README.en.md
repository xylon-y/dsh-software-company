# dsh-software-company - Software Development Team for DeepSeek Harness

> English version (this file). 中文文档：[README.md](README.md)

A **pure-configuration bundle** that adapts the WorkBuddy `software-company` expert team (1 lead + 4 members) into installable **DeepSeek Harness (DSH) 0.3.0-rc.1** agent presets (the host gate is `>=0.3.0-rc.1`; rc.3 / rc.4 / rc.5 / alpha.3 / alpha.4 are outside the declared compatibility). After installation the host gains 5 Agent Presets: one delivery director (the lead) and four specialists; the lead orchestrates delivery through four named delegation tools following a fixed SOP.

This package has **zero JS entry points**: no runtime code, no `dependencies` / `peerDependencies`, no build scripts. All capabilities come from the `@deepseek-ai/dsh-*` packages already shipped with the host profile. Every persona prompt is inlined into its preset via `@deepseek-ai/dsh-persona` `prefix`, and is also provided as a readable copy under `agents/*.md` (static verification asserts they are byte-for-byte identical).

> Canonical roster (from the original `plugin.json`): 齐活林 / Qi (Delivery Director, lead), 许清楚 / Xu (Product Manager), 高见远 / Gao (Architect), 寇豆码 / Kou (Engineer), 严过关 / Yan (QA Engineer).

---

## Compatibility matrix

| Item | Value |
|------|-------|
| Target host | DeepSeek Harness (DSH) |
| Target host version | `0.3.0-rc.1` |
| Official tag | `dsh-v0.3.0-rc.1` |
| Node requirement | `^24.22.3 \|\| >=26.13.1` (`engines.node`) |
| Host gate | `engines.dsh: ">=0.3.0-rc.1"` |
| Plugin version | `0.7.0` |
| Bundle type | Pure configuration (patch layer: `./cordis.patch.yml`) |
| Supported profile | `web` (desktop / headless profiles already ship `@deepseek-ai/dsh-*`) |
| License | MIT |

---

### Web search default in rc.5 (route-based selection)

Since DSH `0.2.2-rc.5`, web search picks its provider by the **model request route**: DeepSeek models use **DeepSeek server-side search over Messages** (search is not charged per call); other routes and non-model-request scenarios use the **DeepSeek Search API**. The host's `WebSearchRequest` gains an optional `llmProvider` field, and the `web_search` tool reads the current route from `agent.session.requestContext()`; the `dsh-base` patch no longer pins `web.searchProvider`.

This bundle does **not** set `web.searchProvider` itself; `tool-web` parameters stay aligned with the official `standard` preset (`fetch: true`, `searchTimeoutMs: 60000`). The provider is chosen in host settings: **Settings -> Plugins -> Web Search & Fetch**, then pick "Auto" (route-based) or a fixed provider.

---

## 0.7.0 / rc.1 incremental notes

This release moves from `0.6.0` / `dsh-v0.2.3-alpha.4` to `0.7.0` / `dsh-v0.3.0-rc.1` (the plugin jumps to `0.7.0` because `0.6.0` was already taken by the concurrent upstream commit):

1. **Version identifiers and gates**: the plugin becomes `0.7.0`, target host / tag become `0.3.0-rc.1` / `dsh-v0.3.0-rc.1`; `engines.dsh` becomes `>=0.3.0-rc.1`; `engines.node` is unchanged (`^24.22.3 || >=26.13.1`). The rc.1 prerelease gate at host `plugin-compatibility.ts:52` still uses `includePrerelease: true`, so `>=0.3.0-rc.1` holds for rc.1 and does not hold for alpha.4.
2. **All upstream 0.6.0 achievements preserved verbatim**: the alpha.4 real-host verification result stays in `runtimeVerification` (four states: rc.3 / rc.5 history + alpha.4 verified + rc.1 static-only); the 5-preset `excludedSkills` matrix and the upstream `n12` assertion are untouched; the PASS / SKIP / FAIL self-check tri-state and the `previousChangeSummary` structure are unchanged.
3. **No capability regression**: 23 `@deepseek-ai/dsh-*` packages, 5 presets (`order: 10-14`), a single `- insert:`, the `sc-` row-id prefix, four lead delegation instances, zero member spawns, the `interrupt` distribution, `applyPatch: false` x5 and the B3 wording are all preserved; the rc.1 official standard preset is byte-identical to alpha.4.
4. **Breaking-change guard**: rc.1's `tool-subagent` removes the `persona` / `toolFilter` fields; this bundle never used them, and the new `n13` negative assertion (exact YAML-key regex, including inline-value form) prevents regression.
5. **Static self-check**: four new assertions `n13` / `n14` / `n15` / `n16` are added; `n9` keeps its two-way honesty ("alpha.4 verified / rc.5 static-only") without overturning the upstream conclusion; **55 checks in total**.
6. **Honest verification status**: `runtimeVerification` appends rc.1 "static self-check + package-level authoritative comparison only, NO 0.3.0-rc.1 real-host verification, PENDING" after the alpha.4 verified result; known limitation #1 mirrors this; no rc.1 runtime claim appears anywhere.
7. **Documentation fixes**: the first-line cross-language links become clickable inline links; the version guidance adds `npm i -g @deepseek-ai/dsh@0.3.0-rc.1` (npm `latest` still points to 0.2.2-rc.5); "since rc.1" is rewritten as "since 0.2.2-rc.1" to remove ambiguity; the cheat sheet gains a cross-reference.

---

## 0.6.0 incremental notes (real-host verification + self-check robustness)

This release builds on `0.5.0` with three changes; **the target host and the `engines` gates are unchanged** (still `0.2.3-alpha.4` / `dsh-v0.2.3-alpha.4`):

1. **alpha.4 real-host evidence added**: verified on DSH NEXT desktop (kernel `0.2.3-alpha.4`, Node `v24.22.3`) - all 5 presets load, the lead holds all four `delegate_to_*` tools, members self-report the correct persona, and the capability matrix checks out item by item (members hold 0 delegation tools and no `create_goal` / `update_goal` / `ask_user_question` / `interrupt_agent`; `document_*` on the product-manager and engineer presets only). The host startup log carries no `software-company` patch warning. `runtimeVerification` and known limitation #1 are updated to "alpha.4 verified on a real host".
2. **Fixed a false failure of the self-check inside an installed tree**: `.github/` and `.gitignore` are repository-only scaffolding and are **not** published per the `files` list in `package.json`, so `0.5.0`'s `l1` / `l2` / `n10` always FAIL when run from a real install path (`<profile>/node_modules/dsh-software-company`) - 46/49, exit code 1. `scripts/verify.mjs` now reports PASS / SKIP / FAIL: those repository-only checks SKIP with the reason printed (while still asserting the path really is absent from `files[]`, so an accidental omission still FAILs) and exit 0. In-repo results are unchanged. Two new checks, `n11` (engines vs stale README compatibility wording, decoupled from CI) and `n12` (skill-catalog narrowing matrix), for **52 checks in total**.
3. **Per-preset skill catalog (removing a real capability degradation)**: `@deepseek-ai/dsh-tool-skill` injects its catalog per agent, so since `0.6.0` every one of the five presets' `tool-skill` rows sets `excludedSkills` - the lead excludes `office` (it has no `tool-document`), the architect and QA exclude `office` + `software-company-sop`, the product-manager and engineer exclude `software-company-sop`. Previously members could see and load skills for which they own no tool (an architect loading `office` and then calling `document_*` always failed with `unknown tool`). The `office` exclusion is kept strictly aligned with the `tool-document` distribution and asserted by `n12`.

---

## 0.5.0 / alpha.4 incremental notes

This release moves from `0.4.0` / `dsh-v0.2.2-rc.5` to `0.5.0` / `dsh-v0.2.3-alpha.4`:

1. **Version identifiers and gates**: the plugin becomes `0.5.0`, target host / tag become `0.2.3-alpha.4` / `dsh-v0.2.3-alpha.4`; `engines.node` becomes `^24.22.3 || >=26.13.1` and `engines.dsh` becomes `>=0.2.3-alpha.4` (the rc.3 / rc.4 / rc.5 / alpha.3 compatibility claim is withdrawn because `tool-document` is not declared-verified on those hosts; the alpha.4 official standard preset is byte-identical to alpha.3).
2. **Package migration (alpha.2 breaking change)**: the PM and engineer presets' row id `tool-office` -> `tool-document`, package -> `@deepseek-ai/dsh-tool-document`; tool names `office_*` -> `document_*`; the activation skill is still `office`, and parameters / results / error codes are unchanged; `dsh-tool-office` topped out at alpha.2.
3. **Wording corrections (pre-existing factual errors, not alpha.4 regressions)**: the `send_message` scope is corrected to "members must not message each other directly (a discipline constraint); at the host level any members in the same subagent tree may message each other, with isolation by prompt constraints and `maxDepth: 1`", and the claim that "member presets provide `interrupt_agent`" is fixed (members set `interrupt: false` and do not register that tool).
4. **Fallback and semantic completion**: `list_agents` gains `{ running, limit, agents }` capacity semantics; `wait_agent` gains the `timeout_ms` range 10000-3600000, the default 30000 and `WAIT_INVALID_TIMEOUT`; the error taxonomy adds `INVALID_TOOL_ARGUMENTS` (retryable by default).
5. **Static self-check**: the whitelist drops `tool-office` and adds `tool-document` plus `tool-cordis` (whitelisted only, not enabled); `k1` asserts against `tool-document`; ten new assertions `n1`-`n10` are added for **49 checks in total**.
6. **Honest verification status**: `runtimeVerification` keeps the rc.3 real-host result and rc.5 static history, and at the time recorded alpha.4 as "static self-check + package-level authoritative comparison only" (superseded by the `0.6.0` alpha.4 real-host run). This bundle is dependency-free and unaffected by the alpha.2 "bundle row package selection rule"; `/office-docx` and similar commands no longer exist - use `/office`.

---

## 0.4.0 / rc.5 incremental notes

This release moves from `0.3.1` / `dsh-v0.2.2-rc.3` to `0.4.0` / `dsh-v0.2.2-rc.5`:

1. **Version identifiers**: the plugin version becomes `0.4.0` and the target host / tag become `0.2.2-rc.5` / `dsh-v0.2.2-rc.5`; the `engines.dsh` floor is `>=0.2.2-rc.3` (at 0.4.0, rc.3 / rc.4 hosts were declared compatible - **that compatibility claim is withdrawn as of 0.5.0**).
2. **Search routing notes**: added the section above, "Web search default in rc.5 (route-based selection)", explaining `llmProvider` / `requestContext()` and the Messages vs Search API split; this bundle does not set `web.searchProvider` itself and `tool-web` parameters are unchanged.
3. **Prompt clarification, fallback and boundaries**: the PM's Open Questions now route questions through `send_message` to the lead, who owns `ask_user_question` for structured clarification; the lead's failure/timeout fallback gains `CONTENT_REFUSED` handling (since rc.4); the architect, engineer and QA collaboration sections each gain a sixth "capability boundary" item.
4. **Self-check assertions**: `scripts/verify.mjs` gains m1 / m2 / m3 (compatibility version fields, dual-state verification note, search-routing terms in both READMEs), h1 / h2 now check both the rc.5 target and the rc.3 compatibility line, for 39 checks in total.
5. **Honest verification status**: `runtimeVerification` and "Known limitations" #1 state that rc.3 was verified on a real host while rc.5 has static self-check only with real-host verification pending; no rc.5 runtime claim is made.

---

## rc.3 incremental adaptation notes

This release moves from `0.1.0` / `dsh-v0.2.2-rc.1` to `0.2.0` / `dsh-v0.2.2-rc.3`:

1. **Version gates realigned**: `engines.dsh` moves from `>=0.2.2-rc.1` to `>=0.2.2-rc.3`, the plugin version becomes `0.2.0`, and the target host tag is `dsh-v0.2.2-rc.3`.
2. **Lead gains `ask_user_question`**: the lead preset mounts `@deepseek-ai/dsh-tool-ask-user` (no extra config) so ambiguous requests can be clarified with structured questions. The four member presets **deliberately do not** mount it - a member asking the user directly would break the rule that all information flows are relayed by the lead.
3. **`tool-subagent-control` `interrupt` made explicit**: all five presets now declare `config.interrupt` explicitly - `true` for the lead (it may need to stop a drifting member) and `false` for members (with `maxDepth: 1` they have no children, so the capability is unusable; this also matches the official standard preset).
4. **Static self-check whitelist aligned with rc.3**: `AUTHORITATIVE_PACKAGES` in `scripts/verify.mjs` now mirrors the full package set of the rc.3 official standard preset (including `tool-ask-user`, `tool-office` (renamed to `tool-document` since alpha.2), `plan-mode`, `command-goal`, `tool-goal`, `workflow-ptc`, `tool-workflow`), plus new dedicated checks for the `tool-ask-user` distribution and the `interrupt` distribution.
5. **Tool matrix stays deliberately narrow**: the whitelist is only an allow-list. At `0.2.0` the bundle introduced **no** host-optional goal / plan / schedule / office capability. `0.3.0` mounts `command-goal` / `tool-goal` (lead only) and `tool-office` (renamed to `tool-document` since alpha.2, product manager + engineer only) per the approved matrix; every orchestration capability stays off (see "Capability enablement matrix (0.3.0)" below).

---

## 0.3.1 incremental notes

1. **CI gate**: new `.github/workflows/verify.yml` runs `node scripts/verify.mjs` on push/PR and greps `agents/`, `skills/`, and `cordis.patch.yml` for the template-variable opener (`{{`) with explicit exit-code handling (match found or scan failure both fail). The e2e-smoke job stays commented out (public CI has no LLM credentials).
2. **Lead fallback**: the lead persona gains two unnumbered sections - "失败与超时兜底（CRITICAL）" (wait with `wait_agent`, check status with `list_agents`, staged handling: probe / request a re-send / `interrupt_agent` + re-delegate with the interruption point) and "横向协商绕行（peer-consult via lead）" - mirrored verbatim in `agents/software-team-lead.md`.
3. **Baseline tool surface documented**: after the capability matrix, the README notes that the table lists 0.3.0-new packages only and describes the baseline tool surface shared by all five presets (`tool-web` parameters, platform-mutually-exclusive `tool-bash`/`tool-pwsh`, etc.).
4. **Cross-platform shell guidance**: the Engineer and QA prompts each gain one line on writing build/test commands per host shell (pwsh-only on Windows hosts, bash on Linux/macOS hosts).
5. **`.gitignore`**: now ignores `.tmp/` (local development residue whose host dumps may contain the literal template opener).

---

## Capability enablement matrix (0.3.0)

| Preset | Added plugin rows | Config | Purpose |
|--------|-------------------|--------|---------|
| `software-company-lead` (`sc-preset-lead`) | `@deepseek-ai/dsh-command-goal` (`command-goal`) + `@deepseek-ai/dsh-tool-goal` (`tool-goal`) | both without config (every field has a default) | the lead tracks cross-stage delivery goals |
| `software-company-product-manager` | `@deepseek-ai/dsh-tool-document` (`tool-document`) | without config (`activationSkills` defaults to `['office']`) | document deliverables (Word / Excel / PPT) |
| `software-company-engineer` | `@deepseek-ai/dsh-tool-document` (`tool-document`) | same as above | same as above |
| `software-company-architect` | no new package | - | zero extension |
| `software-company-qa-engineer` | no new package | - | acceptance reports stay in-conversation; office is not enabled by default |

> Note: the table above lists **packages newly added in 0.3.0 only**. All five presets also share a common **baseline tool surface**: `tool-web` (`fetch: true`, `searchTimeoutMs: 60000`; full parameter list in "Known limitations" #6), `tool-bash` / `tool-pwsh` enabled mutually exclusively per host platform (pwsh on win32, bash otherwise, via `!!js` platform expressions in `disabled`), plus `tool-fs`, `tool-fs-search`, `tool-jobs`, `tool-skill`, `tool-todo`, `tool-present`, `agent-instructions`, `time-context`, and the compaction group.

Design principle: **orchestration capabilities are never opened to members, artifact capabilities are mounted per role** - `plan-mode`, `tool-schedule`, `workflow-ptc` and `tool-workflow` stay at zero occurrences, members still cannot spawn subagents or reach the user behind the lead.

---

## Installation

### CLI

```
dsh plugin --profile web add github:xylon-y/dsh-software-company
```

This adds the repository to `dsh.profile.bundles` of the selected profile.

### Desktop app

Open **Plugins -> Add plugin** and paste the repository URL:

```
https://github.com/xylon-y/dsh-software-company
```

> **Version guidance**: 0.3.0-rc.1 hosts are the recommended target (the official standard preset is byte-identical to alpha.4; note that npm `latest` still points to 0.2.2-rc.5, so install explicitly with `npm i -g @deepseek-ai/dsh@0.3.0-rc.1`); rc.3 / rc.4 / rc.5 / alpha.3 / alpha.4 are outside the declared compatibility. Back up your `~/.dsh` configuration directory before upgrading.

### After installing

**Restart the profile** (or restart the desktop app) so the patch layer participates in config composition. Then run `dsh --dump-config` for a self-check (see below).

---

## Usage

When creating a new session, pick **"软件开发团队 · 交付总监（齐活林 Qi）"** (`software-company-lead`) in the **Agent Preset** selector, or set it as the default preset in settings. Then describe the request: the lead (齐活林 / Qi) first classifies the workflow (Fast mode / BugFix / Standard SOP / Partial workflow) and delegates accordingly.

> Only the lead preset owns the four delegation tools. The four member presets carry only `@deepseek-ai/dsh-tool-subagent-control` (`interrupt: false`, so only `send_message` / `list_agents` are registered, not `interrupt_agent`); they cannot spawn further subagents, and members must not message each other directly - this is a prompt discipline constraint, not a host enforcement (at the host level `send_message` allows any members in the same subagent tree to message each other). Subagent completion notices are delivered to the lead automatically - no polling, no sleep.

---

## 5 Agent Presets and 4 delegation tools

| Role | Name | `config.id` | `order` | Lead delegation tool |
|------|------|------------|---------|----------------------|
| Lead / Delivery Director | 齐活林 (Qi) | `software-company-lead` | 10 | Owns all four tools below |
| Product Manager | 许清楚 (Xu) | `software-company-product-manager` | 11 | `delegate_to_pm` |
| Architect | 高见远 (Gao) | `software-company-architect` | 12 | `delegate_to_architect` |
| Engineer | 寇豆码 (Kou) | `software-company-engineer` | 13 | `delegate_to_engineer` |
| QA Engineer | 严过关 (Yan) | `software-company-qa-engineer` | 14 | `delegate_to_qa` |

`order` uses 10-14 to avoid the official `standard` preset (order 1). Each delegation tool is a distinct `@deepseek-ai/dsh-tool-subagent` instance with `provider: spawn`, `maxDepth: 1`, an explicit `agentPreset`, and a globally unique `toolName`. Instances live in the `delegation` `cordis:group` with `isolate: { workflowEngine: true }` preserved from the official standard preset.

---

## Four workflows

| Workflow | Trigger | Stage order |
|----------|---------|-------------|
| Fast mode | Single-page app / small game / CLI tool / <= 10 source files | Request -> `delegate_to_engineer` (all code in one turn) -> `delegate_to_qa` -> deliver |
| BugFix | A clearly reported bug, not a new feature | Bug report -> `delegate_to_engineer` (locate + fix) -> `delegate_to_qa` (regression only) |
| Standard SOP | Medium/large, multi-module, frontend + backend, > 10 source files | PRD -> system design + task decomposition -> coding + global consistency review -> tests + smart routing |
| Partial workflow | Analysis only | Dispatch a single member: PRD only / architecture review / implementation only / tests only / market research |

Quality gates: the Engineer runs an `IS_PASS` global consistency review (max 2 rounds); QA makes an `Engineer / QA / NoOne` smart-routing decision per round (max 2 test rounds). Other invariants: sequential flow, full prior context forwarded, feedback loops, language consistency, documentation, structured output, incremental-development support, member conclusions are authoritative while the lead only orchestrates. The final delivery summary must contain **TL;DR / Delivery overview / File list / Next-step suggestions**.

---

## Optional skill installation

The full SOP is already inlined into the lead's persona `prefix`, so it works out of the box. The bundled `skills/software-company-sop/SKILL.md` is an **optional project-level enhancement** cheat sheet (routing table, role/delegation mapping, workflow stages, quality gates, delivery spec, message-relay rules).

The `skills/` directory **inside the plugin package is NOT auto-discovered**. `@deepseek-ai/dsh-skill-filesystem` scans `<project>/.dsh/skills`, `<project>/.agents/skills`, `customSkillDirs`, and the user directory, one level deep for `<name>/SKILL.md`. Copy it manually:

```
mkdir -p <project>/.dsh/skills
cp -r skills/software-company-sop <project>/.dsh/skills/
```

The resulting path must be `<project>/.dsh/skills/software-company-sop/SKILL.md`; the model can then load it on demand via the `skill` tool. Do not try `!!js` tricks to guess the package path (fragile and possibly blocked by execution policy).
The user-level `$DSH_HOME/skills` directory and the project-level `.dsh/skills` are **equally valid**: copying once into the user-level directory takes effect globally for all projects (the current deployment uses the user-level directory). This bundle ships no install script, consistent with its zero-`scripts` contract.

Since `0.6.0` this cheat sheet is **visible to the lead only**: all four member presets set `excludedSkills` on their `tool-skill` row to omit `software-company-sop`, so it never appears in a member's catalog, a named `skill` load from a member returns `SKILL_NOT_FOUND`, and the `/software-company-sop` user gesture is ignored by the host. That is deliberate - SOP orchestration is the lead's job and members only need their own role prompts. To re-enable it for one member, delete that entry from the preset's `excludedSkills` list (and update the expected matrix in `scripts/verify.mjs` check `n12`, which will otherwise fail).

---

## Verification

Zero third-party dependencies, plain Node:

```
node scripts/verify.mjs
```

It prints one PASS / SKIP / FAIL line per check plus a summary, and exits with code 1 on any FAIL. `.github/` and `.gitignore` are repository-only scaffolding that is not published with the package, so those three checks (`l1` / `l2` / `n10`) report SKIP instead of FAIL when the package runs from an installed tree (`<profile>/node_modules/dsh-software-company`). Coverage: `package.json` fields and version gates, the `files` manifest, `cordis.patch.yml` structure (single `- insert:`, five `sc-` rows, unique row ids / `config.id`, valid `agentPreset` / `toolName`, no delegation instances in member presets), byte-for-byte `prefix` vs `agents/*.md` agreement, prompt interpolation safety, skill frontmatter and size, the `tool-skill` `excludedSkills` matrix, install commands in both READMEs, and more.

### Composed-config self-check (recommended on a real host)

```
dsh --dump-config
```

Confirm: all five `software-company-*` presets appear in the composed config tree; each preset's `plugins[0]` is `@deepseek-ai/dsh-persona`; only the lead preset has the four `tool-subagent` instances; no host-owned top-level row id was overwritten. Because patch `config` is a **whole-value replacement** (not a deep merge), this bundle only inserts brand-new `sc-`-prefixed rows.

---

## Known limitations (stated honestly)

1. **Verification status (stated honestly)**: verified on DSH NEXT desktop with kernel `0.2.2-rc.3` (all 5 presets loaded, all four `delegate_to_*` tools available, all members self-reported correctly) **and** with kernel `0.2.3-alpha.4` (the same checks plus the full capability matrix item by item, with no `software-company` patch warning in the host log). **`0.2.2-rc.5` had STATIC SELF-CHECK ONLY and was never verified on a real host**; that version has since been superseded by alpha.4. `0.3.0-rc.1` also has STATIC SELF-CHECK plus package-level authoritative comparison only; **NO 0.3.0-rc.1 real-host verification was performed on this machine** and no rc.1 runtime claim is made. Running `dsh --dump-config` on your own host is still recommended. `runtimeVerification` in `compatibility.json` records this state.
2. **Pure-configuration bundle**: no custom runtime tools, UI, or JS entry points; all capabilities depend on the `@deepseek-ai/dsh-*` packages shipped by the host profile.
3. **Token overhead**: the full SOP is injected as a persona `prefix` into the system prompt, so it is carried on every turn and increases per-turn token usage.
4. **Message topology**: at the host level `send_message` allows any two agents in the same subagent tree to message each other (the `list_agents` tool description states "You can message any other agent in the subagent tree"); **that members must not message each other directly is this bundle's prompt discipline constraint, not a host enforcement** - isolation relies on prompt constraints and `maxDepth: 1`. So "all cross-member information flows are relayed by the lead" depends on members honoring the discipline; lateral negotiation goes through the "peer-consult via lead" path, relayed by the lead.
5. **Do not overwrite the official `standard` preset**: this bundle only inserts new `sc-`-prefixed rows and never touches host top-level rows such as `agent-preset-registry`, `system-prompt`, `skill-filesystem`, `tool-skill`, `agent-loop`. Do not hand-edit it into a `replace`.
6. **Enabled tool parameters match the official standard (the tool surface is an intentionally narrow subset)**: this bundle enables the core coding tools; `plan` / `schedule` / `workflow` are deliberately not enabled, `goal` is lead-only and `document` (the `document_*` tools, activation skill `office`) is product-manager + engineer only (see "Capability enablement matrix (0.3.0)" above). For the tools it does enable, parameters match the official standard: shell tools are conditionally disabled per host platform - `@deepseek-ai/dsh-tool-bash` on win32 and `@deepseek-ai/dsh-tool-pwsh` on non-win32 (`disabled` is evaluated in the patch layer via a `!!js` expression); `tool-fs` disables `applyPatch` (since alpha.4 this key is no longer redundant - removing it would enable `apply_patch`, so it is deliberately kept), `tool-fs-search` disables `sampleOverCapGlobResults`, `tool-todo` enables `allowParallelInProgress`, `tool-web` enables `fetch` with `searchTimeoutMs: 60000`, and `compaction-tool-result-pruner` sets `thresholdChars: 8192` / `headChars: 4096` / `tailChars: 1024`. This bundle does **not** set `web.searchProvider` itself: since rc.5 the provider is selected by the host according to the model request route (see "Web search default in rc.5 (route-based selection)" above), which is host behavior rather than a bundle parameter.
7. **Prompt variable interpolation**: DSH interpolates variables inside the persona `prefix`; unregistered variables break prompt assembly. All `prefix` blocks and `agents/*.md` bodies here are guaranteed free of the template-variable opener (two consecutive left curly braces) - do not introduce one when customizing.
8. **Node gate**: `engines.node: "^24.22.3 || >=26.13.1"` is required by DSH 0.2.3-alpha.4 (since alpha.1). `scripts/verify.mjs` itself uses only Node built-ins, but please run it in an environment that satisfies the gate.

---

## Layout

```
dsh-software-company/
├── package.json                 # pure-config declaration + engines gates + dsh.bundle.patch
├── cordis.patch.yml             # one - insert: containing 5 Agent Presets
├── agents/                      # readable DSH persona sources (prefix injected verbatim)
│   ├── software-team-lead.md
│   ├── software-product-manager.md
│   ├── software-architect.md
│   ├── software-engineer.md
│   └── software-qa-engineer.md
├── skills/software-company-sop/SKILL.md   # optional project-level enhancement
├── scripts/verify.mjs          # zero-dependency static self-check
├── README.md（中文，默认首页）/ README.en.md（English）
├── compatibility.json
├── LICENSE
└── .gitignore
```

## License

MIT (c) 2026 xylon-y
