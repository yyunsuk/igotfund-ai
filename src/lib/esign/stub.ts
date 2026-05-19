// Stub e-sign — dev에서 즉시 SIGNED 처리. 실 서명 흐름 검증용.
import type { EsignDriver, SignRequest, SignResult } from './types';

export const stubDriver: EsignDriver = {
  name: 'stub',
  autoCompletes: true,
  async request(input: SignRequest): Promise<SignResult> {
    const id = `stub-${input.documentId}-${Date.now().toString(36)}`;
    return {
      providerRequestId: id,
      status: 'COMPLETED',
      signedAt: new Date(),
    };
  },
};
