'use server';

import {
  approveTransfer,
  rejectTransfer,
  settleTransfer,
} from '@/app/investor/secondary/_lib/actions';

export async function approveRow(formData: FormData): Promise<void> {
  await approveTransfer(formData);
}
export async function rejectRow(formData: FormData): Promise<void> {
  await rejectTransfer(formData);
}
export async function settleRow(formData: FormData): Promise<void> {
  await settleTransfer(formData);
}
