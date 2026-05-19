// Storage provider interface — R2/S3/local 중 무엇을 쓰든 동일 시그니처.
export interface PutResult {
  key: string;
  url: string; // public URL (또는 signed URL)
}

export interface StorageDriver {
  /** 이름: 디버깅·로깅용. */
  readonly name: string;
  /** ENV가 완전하지 않으면 false. UI에서 업로드 비활성 처리. */
  readonly isConfigured: boolean;
  /** 버킷 이름. */
  readonly bucket?: string;
  /** 파일 업로드. configured=false면 throw. */
  put(params: {
    key: string;
    body: Buffer | Uint8Array | ReadableStream<Uint8Array>;
    contentLength?: number;
    contentType?: string;
  }): Promise<PutResult>;
  /** 키 → public URL. */
  publicUrl(key: string): string;
  /** Presigned GET URL (시간 제한 다운로드). V3-12. */
  presignedGetUrl?(key: string, ttlSec?: number): Promise<string>;
  /** 객체 헤드 조회 (사이즈·content-type 검증). */
  head?(key: string): Promise<{ contentLength: number; contentType: string | null } | null>;
  /** 객체 본문을 Buffer로 가져온다 (PDF 합성·인감 합성 등 서버 측 후처리용). */
  get?(key: string): Promise<{ body: Buffer; contentType: string | null } | null>;
}
