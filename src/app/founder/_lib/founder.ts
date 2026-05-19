// founder 페이지들이 공유하는 current founder helper.
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';

export async function getCurrentFounder() {
  const founderId = await getCurrentFounderId();
  if (!founderId) return null;
  return prisma.user.findUnique({
    where: { id: founderId },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      founderCase: true,
    },
  });
}

export async function getCurrentFounderWithDeals() {
  const founderId = await getCurrentFounderId();
  if (!founderId) return null;
  return prisma.user.findUnique({
    where: { id: founderId },
    include: {
      foundedDeals: {
        include: {
          fundDeals: {
            include: {
              fund: {
                include: {
                  gp: { select: { id: true, name: true, gpScenario: true, gpYearsExp: true } },
                  commitments: { select: { id: true, amount: true, status: true } },
                },
              },
            },
          },
          gpStatuses: {
            include: {
              gp: { select: { id: true, name: true, gpScenario: true, gpResponseSlaHours: true } },
            },
          },
        },
      },
    },
  });
}
