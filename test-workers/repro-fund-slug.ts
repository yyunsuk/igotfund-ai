import { prisma } from '../src/lib/prisma';

const SLUG = '내펀드';
const GP_ID = 'cmpak0a4w0001hc8q3e3hgk40';

async function main() {
  const raw = await prisma.fund.findUnique({ where: { slug: SLUG } });
  console.log('findUnique by slug:', raw ? { id: raw.id, name: raw.name, gpId: raw.gpId } : null);

  const byGp = await prisma.fund.findFirst({ where: { slug: SLUG, gpId: GP_ID } });
  console.log('findFirst slug+gpId:', byGp ? { id: byGp.id, name: byGp.name } : null);

  // URL-encoded — Next 라우터가 디코딩 안 했다고 가정하면 이런 일이 일어남
  const encoded = encodeURIComponent(SLUG); // %EB%82%B4%ED%8E%80%EB%93%9C
  const encodedHit = await prisma.fund.findUnique({ where: { slug: encoded } });
  console.log(`findUnique by encoded("${encoded}"):`, encodedHit ? 'HIT' : 'null');

  // 정상화: codePoints 비교
  console.log('SLUG codePoints:', [...SLUG].map((c) => c.codePointAt(0)?.toString(16)));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
