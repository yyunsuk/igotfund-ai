# PRD Index — igotfund-ai-solo

이 디렉토리는 igotfund-ai-solo 플랫폼의 **3개 유저 타입별 PRD + 기능 명세 + 와이어프레임**을 담는다.

## 설계 철학

### 1. 페르소나 분리, 데이터 통합
각 유저 타입은 자신의 시점·니즈에 최적화된 UI/플로우를 갖되, 동일한 **단일 거래(per-deal KPC)** 위에서 실시간으로 데이터를 공유한다.

### 2. "Persuasion Through Usage" UX
설명·튜토리얼이 아니라 **사용 행위 자체가 가치를 드러내는** 설계:
- 창업가: 진단 위저드가 자신의 매출 데이터를 끌어와 자동 IR 생성 → "이게 내 회사구나" 순간
- 투자자: 매물 페이지의 세금환급 시뮬레이터가 실제 ₩ 환급액 즉시 표시 → "이거 안 하면 손해"
- 관리자: 49인 카운터·6개월 합산 알람이 실시간 빨강/노랑/초록 → "안전하다" 확신

### 3. 벤치마크 통합 (상용 레벨)
| 영역 | 벤치마크 | 통합 기능 |
|---|---|---|
| Syndicate 결성 | **AngelList Syndicates** | Per-deal SPV, Lead investor 대시보드 |
| Cap Table·Fund Admin | **Carta** | 캡테이블, 옵션풀, 펀드 회계, ASC 820 가치평가 |
| 마이크로 EXIT | **Acquire.com** | 매물 리스팅, 매수자 매칭, 익명 NDA |
| 한국 M&A | **Fello** | 마이크로 M&A 매칭, 매수자 풀 |
| 조합 결성 SaaS | **엔젤리그** | 정관·약정서 템플릿, KVIC 신청 |
| RBI | **Earnest/Tinyseed/Pipe** | SEAL 계약, 매출 연동 분배 |
| 데이터룸 | **DocSend / Notion Connect** | 보기 추적, 워터마크, 권한 |
| KYC/AML | **Sumsub / Persona** | 자동 신원확인, PEP 스크리닝 |
| e-서명 | **모두싸인 / 도큐사인** | 한국 법적 효력 e-서명 |
| 결제·송금 | **Toss Payments / 오픈뱅킹** | 출자금 입금, 분배 송금 |

## 디렉토리 구조

```
docs/prd/
├── README.md                       # (이 파일)
├── founder/                        # 창업가 PRD
│   ├── prd.md                      # 비전·유저스토리·기능·메트릭
│   ├── features.md                 # 대메뉴별 상세 기능 명세
│   └── wireframes.md               # 핵심 화면 ASCII 와이어프레임
├── investor/                       # 투자자(LP) PRD
│   ├── prd.md
│   ├── features.md
│   └── wireframes.md
└── admin/                          # 관리자/GP 콘솔 PRD
    ├── prd.md
    ├── features.md
    └── wireframes.md
```

## 우선순위 매트릭스 (MoSCoW × Phase)

| 유저 | Must (MVP) | Should (Phase 2) | Could (Phase 3+) |
|---|---|---|---|
| **창업가** | 진단·IR·매물등재·라운드 | RBI 자동집계·EXIT 매칭 | 자체 secondary·라이센싱 |
| **투자자** | KYC·매물열람·청약·출자확인서 | 시뮬레이터·분기분배·secondary | 커뮤니티·인사이트 |
| **관리자** | 49인 카운터·KVIC 서류·회계 | 컴플라이언스 대시보드·세무 | EXIT 협상룸·롤업 매칭 |

## 글로벌 컨벤션

- **언어**: ko-KR primary, en-US secondary toggle
- **통화**: KRW primary, USD secondary
- **인증**: 휴대폰 본인인증(NICE/KCB) + OAuth(카카오·구글)
- **결제**: Toss Payments + 오픈뱅킹
- **알림**: 카카오톡 비즈메시지 + 이메일 + 인앱
- **반응형**: Desktop primary (포트폴리오·실사), Mobile-aware (알림·청약·확인서)
- **다크모드**: 지원 (재무 데이터 가독성)

## 비기능 요구사항 (Cross-cutting)

| 카테고리 | 요구 |
|---|---|
| **보안** | SOC2 Type II 준비, AES-256 at-rest, TLS 1.3, PII 최소수집 |
| **컴플라이언스** | 개인정보보호법, 자본시장법, 전자금융거래법, 신용정보법 |
| **감사** | 모든 자본 행위 immutable log, 7년 보관, 감사 로그 export |
| **성능** | LCP < 2.5s, 매물 검색 응답 < 300ms |
| **가용성** | 99.9% uptime SLA, 다중 AZ, RTO 1h / RPO 15min |
| **국제화** | i18n-ready, 향후 일본·동남아 진출 시 로컬화 |

---

*문서 버전: v0.1 (2026-05-14)*
