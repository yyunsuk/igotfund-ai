export function toWonBigInt(value: number | string | null | undefined): bigint {
  const num = typeof value === 'string' ? Number(value) : (value ?? 0);
  if (!Number.isFinite(num)) return 0n;
  return BigInt(Math.max(0, Math.round(num)));
}

export function toWonBigIntOrNull(value: number | string | null | undefined): bigint | null {
  const result = toWonBigInt(value);
  return result > 0n ? result : null;
}

export function fmtWon(n: number | bigint | null | undefined): string {
  if (n === null || n === undefined) return '₩—';
  const num = typeof n === 'bigint' ? Number(n) : n;
  if (isNaN(num)) return '₩—';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  return `${sign}₩${Math.round(abs).toLocaleString('ko-KR')}`;
}

export function fmtShortWon(n: number | bigint | null | undefined): string {
  if (n === null || n === undefined) return '₩—';
  const num = typeof n === 'bigint' ? Number(n) : n;
  if (isNaN(num)) return '₩—';
  if (num >= 100_000_000) {
    const v = num / 100_000_000;
    return `₩${num % 100_000_000 === 0 ? v.toFixed(0) : v.toFixed(1)}억`;
  }
  if (num >= 10_000_000) {
    const v = num / 10_000_000;
    return `₩${num % 10_000_000 === 0 ? v.toFixed(0) : v.toFixed(1)}천만`;
  }
  if (num >= 10_000) return `₩${(num / 10_000).toFixed(0)}만`;
  return `₩${num.toLocaleString('ko-KR')}`;
}

export function fmtPct(n: number, digits = 1): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtPctSimple(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}

export function fmtRelativeKo(date: Date | string | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  const ms = Date.now() - d.getTime();
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}초 전`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}일 전`;
  return d.toLocaleDateString('ko-KR');
}

export function fmtDateKo(date: Date | string | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getInitial(name: string): string {
  return name.trim().charAt(0) || '?';
}

export function fmtQuarter(date: Date): string {
  const q = Math.floor(date.getMonth() / 3) + 1;
  const yy = String(date.getFullYear() % 100).padStart(2, '0');
  return `${q}Q${yy}`;
}
