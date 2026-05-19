import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { StorageDriver, PutResult } from './types';

const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const BUCKET = process.env.R2_BUCKET ?? 'igotfund-dev';
const PUBLIC_BASE = process.env.R2_PUBLIC_BASE_URL ?? '';
/**
 * 공용 버킷(예: etc)을 다른 자사 서비스와 공유할 때 우리 객체를 격리하기 위한 prefix.
 * caller는 prefix 없는 "논리 키"를 전달; driver가 put/head/get/publicUrl 전부 자동 prepend.
 * DB에 저장된 storageKey도 논리 키 그대로 → prefix 변경 시 데이터 마이그레이션 불필요.
 */
const KEY_PREFIX = (process.env.R2_KEY_PREFIX ?? '').replace(/^\/+|\/+$/g, '');

const configured = Boolean(ACCESS_KEY && SECRET_KEY && ACCOUNT_ID);

function withPrefix(key: string): string {
  const clean = key.replace(/^\/+/, '');
  return KEY_PREFIX ? `${KEY_PREFIX}/${clean}` : clean;
}

let client: S3Client | null = null;
function getClient(): S3Client {
  if (!client) {
    if (!configured) {
      throw new Error(
        'R2 storage가 설정되지 않았습니다. .env에 R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ACCOUNT_ID, R2_BUCKET, R2_PUBLIC_BASE_URL을 설정해 주세요.',
      );
    }
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: ACCESS_KEY!, secretAccessKey: SECRET_KEY! },
    });
  }
  return client;
}

export const r2Driver: StorageDriver = {
  name: 'cloudflare-r2',
  isConfigured: configured,
  bucket: BUCKET,
  async put({ key, body, contentType, contentLength }): Promise<PutResult> {
    const c = getClient();
    const fullKey = withPrefix(key);
    await c.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: fullKey,
        Body: body,
        ContentType: contentType,
        ContentLength: contentLength,
      }),
    );
    // 반환 key는 caller가 DB에 저장할 "논리 키"(prefix 없음).
    return { key, url: PUBLIC_BASE ? this.publicUrl(key) : '' };
  },
  publicUrl(key: string): string {
    if (!PUBLIC_BASE) {
      throw new Error(
        'R2_PUBLIC_BASE_URL이 설정되지 않아 public URL을 생성할 수 없습니다. .env에 공개 도메인(예: https://files.igotfund.io)을 설정해 주세요.',
      );
    }
    return `${PUBLIC_BASE.replace(/\/$/, '')}/${withPrefix(key)}`;
  },
  async presignedGetUrl(key, ttlSec = 300): Promise<string> {
    const c = getClient();
    return getSignedUrl(c, new GetObjectCommand({ Bucket: BUCKET, Key: withPrefix(key) }), {
      expiresIn: ttlSec,
    });
  },
  async head(key): Promise<{ contentLength: number; contentType: string | null } | null> {
    try {
      const c = getClient();
      const res = await c.send(new HeadObjectCommand({ Bucket: BUCKET, Key: withPrefix(key) }));
      return {
        contentLength: Number(res.ContentLength ?? 0),
        contentType: res.ContentType ?? null,
      };
    } catch {
      return null;
    }
  },
  async get(key): Promise<{ body: Buffer; contentType: string | null } | null> {
    try {
      const c = getClient();
      const res = await c.send(new GetObjectCommand({ Bucket: BUCKET, Key: withPrefix(key) }));
      const bytes = await res.Body?.transformToByteArray();
      if (!bytes) return null;
      return {
        body: Buffer.from(bytes),
        contentType: res.ContentType ?? null,
      };
    } catch {
      return null;
    }
  },
};
