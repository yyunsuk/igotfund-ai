// PRD v3 V3-12 — DataRoom 운영 콘솔.
// R2 헬스 + 모든 공유 파일 + 열람 로그.
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { storage } from '@/lib/storage';
import { fmtDateKo } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

export default async function DataRoomAdminPage() {
  const files = await prisma.dataRoomFile.findMany({
    orderBy: { uploadedAt: 'desc' },
    take: 100,
    include: {
      viewers: {
        orderBy: { viewedAt: 'desc' },
        take: 5,
      },
    },
  });
  const total = await prisma.dataRoomFile.count();
  const totalShared = await prisma.dataRoomFile.count({ where: { shared: true } });
  const totalBytes = files.reduce((s, f) => s + (f.fileBytes ?? 0), 0);

  // 실 R2 헬스 — 첫 파일 head 호출로 확인.
  let r2Health: 'healthy' | 'degraded' | 'unconfigured' = 'unconfigured';
  let r2Detail = '';
  if (storage.isConfigured) {
    const firstWithKey = files.find((f) => f.storageKey);
    if (firstWithKey?.storageKey && storage.head) {
      try {
        const head = await storage.head(firstWithKey.storageKey);
        if (head) {
          r2Health = 'healthy';
          r2Detail = `bucket=${storage.bucket} · 최근 파일 ${(head.contentLength / 1024).toFixed(1)} KB · type=${head.contentType ?? '?'}`;
        } else {
          r2Health = 'degraded';
          r2Detail = '최근 파일 head 응답 없음';
        }
      } catch (err) {
        r2Health = 'degraded';
        r2Detail = err instanceof Error ? err.message : String(err);
      }
    } else {
      r2Health = 'healthy';
      r2Detail = `bucket=${storage.bucket} · 업로드 대기 (테스트 파일 없음)`;
    }
  }

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '데이터룸']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>V3-12 — R2 데이터룸 prod 검증 + presigned 다운로드 + 열람 로그</MemoNote>
        <h1 className="t-display-md mt-5">데이터룸 운영 콘솔</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          창업가 업로드 파일을 R2(Cloudflare)에 stream 저장하고, presigned URL(TTL 5분)로
          GP/LP에게 다운로드 권한을 발급합니다. 모든 열람은 <code>DataRoomViewer</code>에 기록됩니다.
        </p>

        {/* 헬스 */}
        <Card className="mt-6 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Pill
              tone={
                r2Health === 'healthy'
                  ? 'success'
                  : r2Health === 'degraded'
                    ? 'warn'
                    : 'danger'
              }
              dot
            >
              {r2Health.toUpperCase()}
            </Pill>
            <span className="t-eyebrow text-[var(--ink-tertiary)]">
              R2 storage · {storage.name}
            </span>
          </div>
          <div className="mono text-[12px] text-[var(--ink-muted)]">
            {storage.isConfigured ? r2Detail : 'R2_* env 미설정 — 업로드 비활성화. (.env.example 참고)'}
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="전체 파일" value={`${total}`} />
          <Stat label="공유된 파일" value={`${totalShared}`} />
          <Stat
            label="최근 100건 용량"
            value={`${(totalBytes / 1024 / 1024).toFixed(1)} MB`}
          />
          <Stat
            label="R2 저장됨"
            value={`${files.filter((f) => f.storageKey).length}/${files.length}`}
          />
        </div>

        <h2 className="t-card-title mt-10 mb-3">최근 업로드 (100건)</h2>
        <Card className="overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">파일</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">카테고리</th>
                <th className="text-right py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">사이즈</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">업로드</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">공유</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">최근 열람</th>
                <th className="text-right py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">다운로드</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.id} className="border-t border-[var(--hairline)] align-top">
                  <td className="py-2.5 px-4">
                    <div className="text-[13px] font-medium">{f.name}</div>
                    <div className="t-caption text-[var(--ink-tertiary)] mono">
                      {f.version} · {f.mimeType ?? '?'}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)]">{f.category}</td>
                  <td className="py-2.5 px-3 mono text-right text-[var(--ink-muted)]">
                    {f.fileSize}
                  </td>
                  <td className="py-2.5 px-3 t-caption text-[var(--ink-tertiary)]">
                    {fmtDateKo(f.uploadedAt)}
                  </td>
                  <td className="py-2.5 px-3">
                    <Pill tone={f.shared ? 'success' : 'neutral'} dot>
                      {f.shared ? '공유' : '비공유'}
                    </Pill>
                  </td>
                  <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)]">
                    {f.viewers[0]
                      ? `${f.viewers[0].viewerHint} · ${fmtDateKo(f.viewers[0].viewedAt)}`
                      : '열람 없음'}
                    {f.viewers.length > 1 && (
                      <span className="text-[var(--ink-tertiary)]"> +{f.viewers.length - 1}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {f.storageKey ? (
                      <a
                        href={`/api/dataroom/${f.id}/download`}
                        className="inline-flex items-center gap-1 text-[var(--gp-trust)] hover:underline mono text-[12px]"
                      >
                        ⤓ presigned
                      </a>
                    ) : (
                      <span className="t-caption text-[var(--ink-tertiary)]">메타만</span>
                    )}
                  </td>
                </tr>
              ))}
              {files.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--ink-subtle)]">
                    업로드된 파일이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <Card className="mt-6 p-5 bg-[var(--canvas)] border-[var(--hairline)]">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">prod 활성화 가이드</div>
          <ol className="text-[12.5px] text-[var(--ink-muted)] space-y-1 list-decimal pl-5">
            <li>Cloudflare 대시보드에서 R2 버킷 생성 + API 토큰 발급.</li>
            <li>
              env 추가: <code className="mono">R2_ACCOUNT_ID</code>, <code className="mono">R2_ACCESS_KEY_ID</code>,
              <code className="mono">R2_SECRET_ACCESS_KEY</code>, <code className="mono">R2_BUCKET</code>,
              <code className="mono">R2_PUBLIC_BASE_URL</code>.
            </li>
            <li>창업가 프로필에서 25MB 이하 파일 1건 업로드 → presigned 다운로드 1건 검증.</li>
          </ol>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[22px] font-semibold mt-1">{value}</div>
    </Card>
  );
}
