// Founder profile — DataRoomFile + DataRoomViewer 실 DB.
import { prisma } from '@/lib/prisma';
import { DataRoomCategory, ViewerRole } from '@prisma/client';
import { getCurrentFounderId } from '@/lib/current-user';

export const DR_CATEGORY_LABEL: Record<DataRoomCategory, string> = {
  PITCH: '피치',
  FINANCIALS: '재무',
  PRODUCT: '제품',
  LEGAL: '법무',
  CAP_TABLE: '주주명부',
  OTHER: '기타',
};

export const ROLE_PILL: Record<ViewerRole, { tone: 'gp' | 'lavender' | 'neutral'; label: string }> = {
  GP: { tone: 'gp', label: 'GP' },
  LP_COMMITTED: { tone: 'lavender', label: '자기 펀드 LP' },
  LP_EXTERNAL: { tone: 'neutral', label: '외부 LP' },
};

export async function getFounderProfileData() {
  const founderId = await getCurrentFounderId();
  if (!founderId) return null;
  const founder = await prisma.user.findUnique({
    where: { id: founderId },
    include: {
      foundedDeals: {
        include: {
          fundDeals: {
            include: {
              fund: {
                include: {
                  commitments: { select: { id: true, amount: true, status: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!founder) return null;

  const [files, viewers] = await Promise.all([
    prisma.dataRoomFile.findMany({
      where: { founderId: founder.id },
      orderBy: { uploadedAt: 'desc' },
    }),
    prisma.dataRoomViewer.findMany({
      where: { file: { founderId: founder.id } },
      orderBy: { viewedAt: 'desc' },
      take: 12,
      include: { file: { select: { name: true } } },
    }),
  ]);

  return { founder, files, viewers };
}
