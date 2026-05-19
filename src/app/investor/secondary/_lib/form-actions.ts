'use server';

// Form-compatible wrappers (return void) for `<form action>` usage.
import {
  cancelListing as _cancel,
  createListing as _create,
  proposeBuy as _propose,
  requestMatch as _requestMatch,
} from './actions';

export async function cancelListing(formData: FormData): Promise<void> {
  await _cancel(formData);
}
export async function createListing(formData: FormData): Promise<void> {
  await _create(formData);
}
export async function proposeBuy(formData: FormData): Promise<void> {
  await _propose(formData);
}
export async function requestMatch(formData: FormData): Promise<void> {
  await _requestMatch(formData);
}
