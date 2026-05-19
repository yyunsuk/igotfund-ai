# Probe — Handoff (2026-05-07, Sprint 1~6 완료)

> 다음 Claude Code 세션이 *이 프레임워크를 도구로 사용하면서* 후속 작업을
> 이어가기 위한 가이드. 메모리: `~/.claude/projects/.../memory/project_probe_framework.md`

## 60초 진입 — 동작 검증

```bash
cd /Users/joey/dev/code/work/fantalk/fantalk

# 1. 환경 진단 (DB / plugins / scenarios / capability coverage)
pnpm probe:doctor

# 2. 전체 sweep — 13 KB API 시나리오는 confidently PASS, 4 ingestion E2E 는 sweep 에서 flaky.
#    ⚠ BullMQ worker 가 살아있어야 함 (`pnpm worker` 또는 `dev:all` 별도 터미널)
#    ⚠ ingestion E2E (04~07) 는 sweep 동시 LLM 부하로 가끔 fail.
#       단일 검증: pnpm probe:run ingestion/04 (그리고 05/06/07) 으로 보장.
pnpm probe:sweep --concurrency=2

# 3. ReAct agent 단일 검증 — LLM 이 자율로 KB API 격리 공격 시도 후 STOP
pnpm probe:run explore/40

# 4. Replay (P0-2) — 가장 최근 sweep 동일 시나리오 셋 재실행
pnpm probe:replay

# 5. LLM fuzz (P0-3) — 시나리오 1개를 N개 boundary 변종으로 변형 → 실행
pnpm probe:fuzz ingestion/02 --variations=4

# 5.5. Ingestion E2E single-run (Sprint 5+6 — sweep flaky 라 single 권장)
pnpm probe:run ingestion/04   # Post → KnowledgeSuggestion (~90s)
pnpm probe:run ingestion/05   # 동일 Post 재 dispatch dedup (~3m)
pnpm probe:run ingestion/06   # 크리에이터 OUTBOUND DM → DM_EXTRACT (~90s)
pnpm probe:run ingestion/07   # 크리에이터 Comment → FAQ/TONE_SAMPLE (~90s)

# 6. Self-heal (P2-4) — fuzz fail 변종을 healer 에 자동 dispatch + apply + re-run
pnpm probe:fuzz ingestion/02 --heal --apply

# 7. Explain (P3-9) — 가장 최근 sweep 의 자연어 요약 markdown
pnpm probe:explain

# 8. Baseline inject (P2-5) — pairwise regression 모드 (활성 시나리오는 P1-4 후속)
pnpm probe run retrieval/30 --baseline-run=<earlier-run-id>
```

회귀 발견 시 즉시:

```bash
pnpm probe:heal <pattern>                  # patch proposal 만 출력
pnpm probe:heal <pattern> --apply          # P0-1: 자동 적용 + re-run + 회귀 보고
```

---

## 무엇을 만들었나

| 영역 | 위치 | 핵심 |
|------|------|------|
| **Core** (도메인 무관) | `probe/core/` | Plugin SPI + Zod 시나리오 + Judge (deterministic + LLM rubric + pairwise) + Runner + Reporter + CLI |
| **Agent** (LLM-driven QA) | `probe/core/agent/` | Investigator / Explorer / Healer / Triager / Generator |
| **Knowledge-Base plugin** | `probe/plugins/knowledge-base/` | 13 시나리오 (ingestion/matrix/scope/retrieval/explore) |
| **Conversation plugin** | `probe/plugins/conversation/` | Stub. CWT 코드는 보존 (`cwt:full` 그대로) |

## 사용자 의도 = "Claude 가 직접 컨트롤" 매핑

| 의도 | 실현 |
|------|------|
| 결과가 LLM-친화적 | finding.md 의 `## 🔍 Investigation` 섹션 (severity/hypotheses/suspect areas/recommended grep) + `## 🔬 Cross-scenario patterns` |
| Adaptive driver | `explore:` step → ReAct 루프 (DriverSpec 메타 → LLM 이 payload 자율 작성) |
| Auto-fix | `probe heal <pattern>` → 의심 파일 내용까지 LLM 에 보내 patch proposal 받음. 적용은 Claude Code 가. |
| 패턴 발견 | Triager 가 sweep 결과 Jaccard 그루핑 (suspect 영역 ≥0.5 겹치는 실패들 묶음) |
| 시나리오 자동 작성 | `probe generate scenario --domain --intent` → schema-valid YAML 출력 |

## 핵심 architectural 결정 (절대 잊지 말 것)

1. **Judge = `claude-sonnet-4-6`**, *NOT* `claude-opus-4-7` (temperature param 거부). Opus 는 *운영자* (Claude Code 자신).
2. **Cookie**: `activeWorkspaceSlug=<slug>` (이름 + 값 둘 다 정확히). `lib.ts:kbApi` 가 ID→slug lookup.
3. **Cleanup**: `createdAt: { gte: ctx.startedAt }` 필수. 안 그러면 concurrency>1 race.
4. **DriverSpec.returns** 필드: 새 driver 작성 시 *항상* 작성. LLM 시나리오 정확도 직결.
5. **Bare names**: `act.driver`, `inspect.inspector`, `setup[].type` 모두 plugin 접두어 없이. `requires` 는 capability, `explore.tools` 만 `plugin/name`.
6. **Assertion value `$captures.X` 자동 해소** 됨 (`expandCaptureRefsInAssertion`).

## Sprint 3+4 완료 (2026-05-07) — P0 + P3-9 + P2-4 + P2-5 모두 close

| ID | 무엇 | 어떻게 호출 |
|----|------|------------|
| P0-1 | Healer auto-apply | `pnpm probe:heal <pattern> --apply` — patch byte-exact replace + 자동 re-run |
| P0-2 | Probe replay | `pnpm probe:replay [run-id]` — sweep.json manifest 로 동일 시나리오 셋 재실행 |
| P0-3 | LLM-driven fuzz | `pnpm probe:fuzz <scenario> --variations=N` — boundary 변형 + 실행. `--repeat` 로 옛 모드 보존 |
| P3-9 | Probe explain | `pnpm probe:explain [run-id]` — 자연어 markdown 요약. all-pass 는 deterministic, 실패 시만 LLM 호출 |
| P2-4 | Fuzz → Healer auto-dispatch | `pnpm probe:fuzz <s> --heal [--apply]` — fail 변종을 healer 에 dispatch (self-heal 1 cycle) |
| P2-5 | Pairwise baseline inject | `pnpm probe run <s> --baseline-run=<id>` — prior run captures 시드. judge.ts 의 `$baseline.X` resolver 그대로 작동 |

핵심 구현 결정:
- **healer**: `PatchProposal.oldString`/`newString` (Edit-shaped). `applyPatch` 6 case 가드 (없음/다중매치/no-op/파일누락/empty/정상). LLM prompt 가 byte-exact + uniqueness 강제.
- **replay**: `JsonReporterManifest` 를 sweep.json 에 직렬화. 디폴트 reporter 에 `json` 추가 — replay 가능 artifact 가 항상 생긴다.
- **fuzz**: 신규 `core/agent/fuzzer.ts`. JSON `{variants:[{label,rationale,yaml}]}` 출력. 하드 컨스트레인트로 `requires`/`setup`/`teardown`/identifier 보존, payload 값만 변형.
- **explain**: 신규 `core/agent/explainer.ts`. happy-path 는 LLM 호출 없이 한 줄 (cost 절약), 실패 시만 4-section markdown (Healthy/Regressed/Where/Confidence) ≤300단어.
- **fuzz --heal**: cmdFuzz 에 fail 한 run 들 모아 healer 에 forward. `--apply` 함께 시 패치 적용 + 변종 re-run.
- **pairwise baseline**: `ScenarioRunResult.captures?` 추가 → sweep.json 자동 직렬화 (`_baseline` 키는 snapshot 전 제거하여 recursion 차단). `ProbeConfig.baselineCaptures?` 신설 → `buildContext` 가 ctx.captures._baseline 으로 시드. judge.ts 수정 0.

## 후속 작업 — 우선순위 (다음 세션 진입점)

Sprint 4 후 P0 + P3-9 + P2-4 + P2-5 모두 close. 다음 진입은 **P1 plugin 확장** 1순위.

### P1 (Plugin 확장 — 1순위 후보)

**1. Conversation plugin 본격 이전**
- `cwt/simulators/*.ts` (12 파일) → `plugins/conversation/drivers/`
- `cwt/inspectors/*.ts` → `plugins/conversation/inspectors/`
- `cwt/setup/*.ts` → `plugins/conversation/seeders/`
- 첫 시나리오를 `cwt/scenarios/01-*.yaml` 에서 probe-format 으로 1개 변환해 보기
- 25 시나리오 점진 포팅. `cwt:full` 은 보존 (legacy)

**2. 새 plugin 1개 추가** — `automation` 또는 `brand-dna`
- `definePlugin` 한 번 + scenarios 디렉토리 + 5-10 시나리오
- SPI 검증 + plugin 다양성 입증

**3. Inspector 의 일반화** — 현재 KB inspector 만 spec 추가됨

**4. llm_pairwise 활성 시나리오 추가** — Sprint 4 에서 인프라 완성. 시나리오에 `assert: [{ type: llm_pairwise, baseline: '$baseline.X', criteria: '...' }]` 추가하면 즉시 regression 추적 가능. 시작점: 시나리오 1개에 응답 텍스트 비교 assertion.

### P2 (Robustness)

**5. eval-the-eval** — 인간 라벨 50-100 샘플 fixture (`probe/core/agent/eval-fixtures/`). 각 agent 의 출력을 사람-라벨과 비교 → judge 신뢰도 측정.
**6. Cross-tenant 시나리오** — 현재는 single tenant 의 multi-workspace. 다른 tenant 의 leak 검증.
**7. npm package 분리** — `core/` 와 fantalk-tied 분리 (config.ts, prisma). `@anthropic/probe-core` + per-domain plugin npm. ~1주.

### P3 (DX)

**8. Watch 모드** — `--watch` 시 파일 변경 → 자동 재실행
**9. Explainer html dashboard** — 현재 markdown 만. 실패 트렌드 / heatmap.

---

## 다음 세션 진입 프롬프트 (사용자가 복사-붙여넣기)

```text
test-workers/probe/HANDOFF.md 와 메모리 `Probe LLM-driven 테스트 프레임워크`
를 먼저 읽어. Sprint 4 까지 P0 + P3-9 + P2-4 + P2-5 모두 close (13/13 PASS).
다음 P1 중 진행:

[옵션 A] Conversation plugin 본격 이전 (P1-1) — cwt/simulators 12개 → plugins/conversation/
[옵션 B] 새 plugin 추가 (P1-2) — automation 또는 brand-dna
[옵션 C] llm_pairwise 활성 시나리오 추가 (P1-4) — 인프라는 Sprint 4 에서 완성, 시나리오 0
[옵션 D] npm package 분리 (P2-7) — core/ 추출 + fantalk-tied 추상화
[옵션 E] 위 옵션 중 사용자 결정

진행은 자율 이터레이션 (1차 구현 → sweep 회귀 확인 → fix → 다시 sweep).
각 sprint 완료 시 변경 요약 + 다음 옵션 제안. 끝나면 메모리/handoff 업데이트.
```

또는 더 짧게:

```text
probe 프레임워크 후속 P1 진행. 메모리 `Probe LLM-driven 테스트 프레임워크`
참고. 현재 13/13 PASS 인지 doctor/sweep 으로 먼저 확인 후 시작.
```

---

## 변경된 파일 (commit 전 확인용)

Sprint 1+2 (이전 세션):
```
test-workers/probe/                            (새 디렉토리, ~30 파일)
test-workers/probe.config.ts                   (새 파일)
test-workers/probe/HANDOFF.md                  (이 파일)
package.json                                   (probe:* scripts)
```

Sprint 3 (이전 세션):
```
test-workers/probe/core/agent/healer.ts        (M — oldString/newString + applyPatch)
test-workers/probe/core/agent/fuzzer.ts        (NEW — LLM-driven 변형)
test-workers/probe/core/cli.ts                 (M — replay verb 본격, --apply, fuzz 재작성)
test-workers/probe/core/reporter.ts            (M — JsonReporterManifest)
test-workers/probe/core/config.ts              (M — 디폴트 reporter = console+json)
package.json                                   (M — probe:replay script 추가)
```

Sprint 4 (이전 세션):
```
test-workers/probe/core/agent/explainer.ts     (NEW — 자연어 sweep 요약)
test-workers/probe/core/cli.ts                 (M — cmdExplain, fuzz --heal/--apply, --baseline-run, loadBaselineCaptures)
test-workers/probe/core/types.ts               (M — ScenarioRunResult.captures + ProbeConfig.baselineCaptures)
test-workers/probe/core/runner.ts              (M — baseline 시드 + captures snapshot)
package.json                                   (M — probe:explain script 추가)
```

Sprint 5 (이전 세션):
```
test-workers/probe/plugins/knowledge-base/drivers.ts        (M — dispatch-post-ingestion 신규)
test-workers/probe/plugins/knowledge-base/inspectors.ts     (M — count-suggestions-for-post 신규)
test-workers/probe/plugins/knowledge-base/seeders.ts        (M — post-fixture + cleanup-probe-posts 신규)
test-workers/probe/plugins/knowledge-base/index.ts          (M — capability knowledge-ingestion-pipeline 추가)
test-workers/probe/plugins/knowledge-base/scenarios/ingestion/04-post-to-suggestion.yaml  (NEW)
test-workers/probe/plugins/knowledge-base/scenarios/ingestion/05-post-dedup.yaml          (NEW)
```

Sprint 6 (이번 세션):
```
test-workers/probe/plugins/knowledge-base/drivers.ts        (M — dispatch-dm-outbound-ingestion + dispatch-comment-ingestion)
test-workers/probe/plugins/knowledge-base/inspectors.ts     (M — count-suggestions-by-source 일반화)
test-workers/probe/plugins/knowledge-base/seeders.ts        (M — dm-message-fixture + cleanup-probe-dm-messages + comment-fixture + cleanup-probe-comments)
test-workers/probe/plugins/knowledge-base/scenarios/ingestion/06-dm-to-suggestion.yaml      (NEW)
test-workers/probe/plugins/knowledge-base/scenarios/ingestion/07-comment-to-suggestion.yaml (NEW)
test-workers/probe/plugins/knowledge-base/scenarios/ingestion/05-post-dedup.yaml            (M — fact-level dedup 정확 검증)
```

CWT (`test-workers/cwt/`) 는 변경 없음. 기존 `pnpm cwt:full` 그대로 동작.
