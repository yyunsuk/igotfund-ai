/**
 * R2 자격증명/버킷/prefix 연결 스모크 테스트.
 *   pnpm tsx --env-file=.env test-workers/r2-smoke.ts
 *
 * driver를 통해 호출하므로 R2_KEY_PREFIX가 실제 prepend되는지까지 검증.
 * 임시 키(`_smoke/<ts>.txt`)를 쓰고 마지막에 raw S3 client로 직접 지웁니다.
 */
import { S3Client, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { r2Driver } from '../src/lib/storage/r2';

const { R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_KEY_PREFIX } =
  process.env;

if (!r2Driver.isConfigured) {
  console.error('❌ R2 driver 설정되지 않음. .env의 R2_* 확인 필요');
  process.exit(1);
}

const rawClient = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID!,
    secretAccessKey: R2_SECRET_ACCESS_KEY!,
  },
});

const logicalKey = `_smoke/${Date.now()}.txt`;
const expectedFullKey = R2_KEY_PREFIX
  ? `${R2_KEY_PREFIX.replace(/^\/+|\/+$/g, '')}/${logicalKey}`
  : logicalKey;
const body = `igotfund r2 smoke ${new Date().toISOString()}\n`;

async function main() {
  console.log(`📦 bucket=${R2_BUCKET}  prefix=${R2_KEY_PREFIX || '(none)'}`);
  console.log(`   logical-key=${logicalKey}`);
  console.log(`   full-key=${expectedFullKey}`);

  // 1) PUT (driver 경유 → prefix 자동 prepend)
  const putRes = await r2Driver.put({
    key: logicalKey,
    body: Buffer.from(body),
    contentType: 'text/plain',
    contentLength: body.length,
  });
  console.log(`✅ PUT       driver returned key=${putRes.key}`);
  if (putRes.key !== logicalKey) {
    throw new Error(`driver가 prefix를 반환 key에 포함시킴 — 논리 키만 반환해야 함`);
  }

  // 2) raw HEAD으로 prefix가 실제로 적용됐는지 검증
  const rawHead = await rawClient.send(
    new HeadObjectCommand({ Bucket: R2_BUCKET!, Key: expectedFullKey }),
  );
  console.log(`✅ RAW HEAD  ${expectedFullKey} → ${rawHead.ContentLength} bytes (prefix 적용 확인)`);

  // 3) driver HEAD (논리 키)
  const head = await r2Driver.head!(logicalKey);
  console.log(`✅ HEAD      driver(${logicalKey}) → ${head?.contentLength} bytes`);

  // 4) Presigned GET
  const signed = await r2Driver.presignedGetUrl!(logicalKey, 60);
  const signedRes = await fetch(signed);
  console.log(`✅ SIGNED    ${signedRes.status}  ${signed.slice(0, 90)}...`);

  // 5) Public URL (prefix 포함돼야 함)
  try {
    const pubUrl = r2Driver.publicUrl(logicalKey);
    const pubRes = await fetch(pubUrl);
    const pubBody = pubRes.ok ? await pubRes.text() : '(접근 불가)';
    console.log(
      `${pubRes.ok ? '✅' : '⚠️ '} PUBLIC    ${pubRes.status}  ${pubUrl}\n            body=${pubBody.trim().slice(0, 60)}`,
    );
  } catch (err) {
    console.log(`⚠️  PUBLIC    skip (${(err as Error).message})`);
  }

  // 6) DELETE (raw client로 정리)
  await rawClient.send(new DeleteObjectCommand({ Bucket: R2_BUCKET!, Key: expectedFullKey }));
  console.log(`🧹 DELETE    ${expectedFullKey}`);

  console.log('\n🎉 R2 + prefix 격리 성공 — driver 통해 호출하면 자동으로 prefix 처리됨.');
}

main().catch((err) => {
  console.error('❌ R2 smoke 실패:', err);
  process.exit(1);
});
