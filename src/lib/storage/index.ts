// Storage 진입점 — driver 선택 + 공용 헬퍼.
import { r2Driver } from './r2';
import type { StorageDriver } from './types';

export const storage: StorageDriver = r2Driver;

export function buildObjectKey(category: string, ownerId: string, fileName: string): string {
  const ts = Date.now().toString(36);
  const safe = fileName.replace(/[^\w.\-가-힣]/g, '_').slice(-80);
  return `${category}/${ownerId.slice(0, 12)}/${ts}-${safe}`;
}

export function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
