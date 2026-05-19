'use server';

// compliance/_lib/actions.ts — ComplianceEvent acknowledgement action.
// metadata.acknowledged 플래그를 true로 마킹 (active list에서 제거 효과는 UI에서 처리).

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export interface AckResult {
  ok: boolean;
  message: string;
}

export async function acknowledgeEvent(eventId: string): Promise<AckResult> {
  if (!eventId) {
    return { ok: false, message: '이벤트 ID가 필요합니다.' };
  }
  try {
    const event = await prisma.complianceEvent.findUnique({ where: { id: eventId } });
    if (!event) {
      return { ok: false, message: '이벤트를 찾을 수 없습니다.' };
    }

    const prevMeta =
      event.metadata && typeof event.metadata === 'object' && !Array.isArray(event.metadata)
        ? (event.metadata as Record<string, unknown>)
        : {};

    const nextMeta = {
      ...prevMeta,
      acknowledged: true,
      acknowledgedAt: new Date().toISOString(),
    };

    await prisma.complianceEvent.update({
      where: { id: eventId },
      data: { metadata: nextMeta },
    });

    revalidatePath('/admin/compliance');
    return { ok: true, message: '조치 완료로 기록되었습니다.' };
  } catch (err) {
    return {
      ok: false,
      message: `조치 처리 실패: ${err instanceof Error ? err.message : '알 수 없는 오류'}`,
    };
  }
}
