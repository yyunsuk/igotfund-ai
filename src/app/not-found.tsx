import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';

export const dynamic = 'force-static';

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--canvas)]">
      <div className="flex-1 px-8 py-20 max-w-[760px] mx-auto w-full">
        <MemoNote>404 · PAGE NOT FOUND</MemoNote>
        <h1 className="mt-5 t-display-md">찾을 수 없는 페이지입니다</h1>
        <p className="mt-3 t-subhead">
          요청하신 페이지가 이동했거나 더 이상 존재하지 않습니다. 워크스페이스 홈에서 다시 시작해 주세요.
        </p>

        <Card className="mt-8 p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">워크스페이스로 이동</div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Link href="/admin" className="block">
              <Card className="p-4 hover:bg-[var(--surface-2)] cursor-pointer">
                <div className="mono text-[12px] text-[var(--gp-trust)]">GP</div>
                <div className="mt-1 text-[14px] font-semibold text-[var(--ink)]">/admin</div>
                <p className="mt-2 t-caption text-[var(--ink-tertiary)]">펀드·LP·매물 운용</p>
              </Card>
            </Link>
            <Link href="/investor" className="block">
              <Card className="p-4 hover:bg-[var(--surface-2)] cursor-pointer">
                <div className="mono text-[12px] text-[var(--primary)]">LP</div>
                <div className="mt-1 text-[14px] font-semibold text-[var(--ink)]">/investor</div>
                <p className="mt-2 t-caption text-[var(--ink-tertiary)]">약정·포트폴리오·분배</p>
              </Card>
            </Link>
            <Link href="/founder" className="block">
              <Card className="p-4 hover:bg-[var(--surface-2)] cursor-pointer">
                <div className="mono text-[12px] text-[var(--try-amber)]">F</div>
                <div className="mt-1 text-[14px] font-semibold text-[var(--ink)]">/founder</div>
                <p className="mt-2 t-caption text-[var(--ink-tertiary)]">진단·매물·IR</p>
              </Card>
            </Link>
          </div>
        </Card>

        <div className="mt-6">
          <Link href="/">
            <Button variant="ghost" size="md">
              ← 홈으로 돌아가기
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
