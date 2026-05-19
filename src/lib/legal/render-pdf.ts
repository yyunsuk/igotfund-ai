// P1-2 — 조합원명부 / 출자증표 / 조합인감등록부 PDF 합성.
// pdf-lib + @pdf-lib/fontkit + NanumGothic 임베드.
import { PDFDocument, rgb, type PDFFont, type PDFImage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const FONT_REG = path.join(process.cwd(), 'public', 'fonts', 'NanumGothic-Regular.ttf');
const FONT_BOLD = path.join(process.cwd(), 'public', 'fonts', 'NanumGothic-Bold.ttf');

let _regBytes: Uint8Array | null = null;
let _boldBytes: Uint8Array | null = null;

async function loadFontBytes(): Promise<{ reg: Uint8Array; bold: Uint8Array }> {
  if (!_regBytes) _regBytes = await readFile(FONT_REG);
  if (!_boldBytes) _boldBytes = await readFile(FONT_BOLD);
  return { reg: _regBytes, bold: _boldBytes };
}

interface PdfCtx {
  doc: PDFDocument;
  reg: PDFFont;
  bold: PDFFont;
  stamp: PDFImage | null;
}

async function createCtx(stampPng?: Buffer | null): Promise<PdfCtx> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const { reg, bold } = await loadFontBytes();
  const regFont = await doc.embedFont(reg, { subset: true });
  const boldFont = await doc.embedFont(bold, { subset: true });
  let stampImg: PDFImage | null = null;
  if (stampPng) {
    try {
      stampImg = await doc.embedPng(stampPng);
    } catch {
      try {
        stampImg = await doc.embedJpg(stampPng);
      } catch {
        stampImg = null;
      }
    }
  }
  return { doc, reg: regFont, bold: boldFont, stamp: stampImg };
}

/** PDF·텍스트 본문용 천단위 콤마 (통화 기호 없음). 기존 fmtWon은 ₩ prefix가 붙어 PDF 양식에 부적합. */
export function fmtKrw(amount: bigint | number): string {
  const n = typeof amount === 'bigint' ? Number(amount) : amount;
  return new Intl.NumberFormat('ko-KR').format(n);
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────────────────────────────────
// 1) 조합원명부 — KBAN 양식 매칭 (연번·조합원명·생년월일·주소·연락처·출자좌수·계)
// ─────────────────────────────────────────────────────────────────────────

export interface MemberRosterData {
  fundName: string;
  gpName: string;
  formationDate: Date;
  unitKrw: bigint; // 1좌 (100만원 디폴트)
  totalCommitKrw: bigint;
  members: Array<{
    name: string;
    birthDateOrBizNo: string; // YYYY-MM-DD or 000-00-00000
    address: string;
    phone: string;
    committedKrw: bigint;
  }>;
  stampPng?: Buffer | null;
}

export async function renderMemberRoster(data: MemberRosterData): Promise<Buffer> {
  const ctx = await createCtx(data.stampPng);
  const page = ctx.doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const margin = 40;
  let y = height - margin;

  page.drawText('조합원명부', {
    x: width / 2 - 40, y, size: 18, font: ctx.bold, color: rgb(0, 0, 0),
  });
  y -= 30;
  page.drawText(`조합명: ${data.fundName}`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 16;
  page.drawText(`업무집행조합원(GP): ${data.gpName}`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 16;
  page.drawText(`결성일자: ${fmtDate(data.formationDate)}`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 24;

  // 표 헤더
  const colXs = [margin, margin + 30, margin + 100, margin + 170, margin + 330, margin + 410, margin + 470];
  const headers = ['연번', '조합원명', '생년월일', '주소', '연락처', '출자좌수', '출자액'];
  page.drawLine({ start: { x: margin, y: y + 4 }, end: { x: width - margin, y: y + 4 }, thickness: 0.8 });
  for (let i = 0; i < headers.length; i++) {
    page.drawText(headers[i], { x: colXs[i] + 2, y: y - 12, size: 9, font: ctx.bold });
  }
  y -= 18;
  page.drawLine({ start: { x: margin, y: y }, end: { x: width - margin, y }, thickness: 0.6 });
  y -= 4;

  // 행
  for (let i = 0; i < data.members.length; i++) {
    if (y < 100) {
      // 페이지 넘김
      const newPage = ctx.doc.addPage([595.28, 841.89]);
      y = newPage.getSize().height - margin;
      page.drawText('(다음 페이지 계속)', { x: width / 2 - 40, y: 60, size: 8, font: ctx.reg });
    }
    const m = data.members[i];
    const units = data.unitKrw > 0n ? Number(m.committedKrw / data.unitKrw) : 0;
    const row = [
      String(i + 1),
      m.name,
      m.birthDateOrBizNo,
      m.address.slice(0, 22),
      m.phone,
      `${units}`,
      fmtKrw(m.committedKrw),
    ];
    for (let j = 0; j < row.length; j++) {
      page.drawText(row[j] ?? '', { x: colXs[j] + 2, y: y - 10, size: 8.5, font: ctx.reg });
    }
    y -= 18;
    page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.3 });
    y -= 2;
  }

  // 합계
  const totalUnits = data.unitKrw > 0n ? Number(data.totalCommitKrw / data.unitKrw) : 0;
  y -= 8;
  page.drawText(`합 계`, { x: margin + 30, y, size: 10, font: ctx.bold });
  page.drawText(`${totalUnits}좌`, { x: colXs[5], y, size: 10, font: ctx.bold });
  page.drawText(`${fmtKrw(data.totalCommitKrw)}원`, { x: colXs[6], y, size: 10, font: ctx.bold });

  // GP 인감
  y -= 60;
  page.drawText(`위 사실을 증명합니다.`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 16;
  page.drawText(`${fmtDate(new Date())}`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 16;
  page.drawText(`업무집행조합원 ${data.gpName}`, { x: margin, y, size: 11, font: ctx.reg });
  if (ctx.stamp) {
    page.drawImage(ctx.stamp, { x: margin + 200, y: y - 30, width: 60, height: 60, opacity: 0.85 });
  } else {
    page.drawText('(조합인감 미등록)', { x: margin + 200, y, size: 9, font: ctx.reg, color: rgb(0.6, 0.2, 0.2) });
  }

  const bytes = await ctx.doc.save();
  return Buffer.from(bytes);
}

// ─────────────────────────────────────────────────────────────────────────
// 2) 출자증표 (LP별 1매)
// ─────────────────────────────────────────────────────────────────────────

export interface CapitalReceiptData {
  fundName: string;
  gpName: string;
  lpName: string;
  lpBirthDateOrBizNo: string;
  committedKrw: bigint;
  paidKrw: bigint; // 출자완납액
  paidAt: Date | null;
  unitKrw: bigint;
  stampPng?: Buffer | null;
}

export async function renderCapitalReceipt(data: CapitalReceiptData): Promise<Buffer> {
  const ctx = await createCtx(data.stampPng);
  const page = ctx.doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 50;
  let y = height - margin;

  page.drawText('출자증표', {
    x: width / 2 - 35, y, size: 20, font: ctx.bold,
  });
  y -= 40;

  const committedUnits = data.unitKrw > 0n ? Number(data.committedKrw / data.unitKrw) : 0;
  const paidUnits = data.unitKrw > 0n ? Number(data.paidKrw / data.unitKrw) : 0;

  const rows: Array<[string, string]> = [
    ['조합명', data.fundName],
    ['조합원 성명', data.lpName],
    ['생년월일·법인등록번호', data.lpBirthDateOrBizNo],
    ['출자약정액', `${fmtKrw(data.committedKrw)}원 (${committedUnits}좌)`],
    ['출자완납액', `${fmtKrw(data.paidKrw)}원 (${paidUnits}좌)`],
    ['1좌 금액', `${fmtKrw(data.unitKrw)}원`],
    ['완납일', data.paidAt ? fmtDate(data.paidAt) : '(미완납)'],
  ];

  for (const [k, v] of rows) {
    page.drawText(`${k}:`, { x: margin, y, size: 11, font: ctx.bold });
    page.drawText(v, { x: margin + 150, y, size: 11, font: ctx.reg });
    y -= 22;
  }

  y -= 40;
  page.drawText('위 조합원이 본 조합에 출자한 사실을 증명합니다.', {
    x: margin, y, size: 11, font: ctx.reg,
  });
  y -= 26;
  page.drawText(`발급일: ${fmtDate(new Date())}`, { x: margin, y, size: 11, font: ctx.reg });
  y -= 26;
  page.drawText(`업무집행조합원 ${data.gpName}`, { x: margin, y, size: 11, font: ctx.reg });

  if (ctx.stamp) {
    page.drawImage(ctx.stamp, { x: margin + 250, y: y - 30, width: 70, height: 70, opacity: 0.85 });
  } else {
    page.drawText('(조합인감 미등록)', {
      x: margin + 250, y, size: 9, font: ctx.reg, color: rgb(0.6, 0.2, 0.2),
    });
  }

  const bytes = await ctx.doc.save();
  return Buffer.from(bytes);
}

// ─────────────────────────────────────────────────────────────────────────
// 3) 조합인감등록부 — 인감 이미지 + GP 명시
// ─────────────────────────────────────────────────────────────────────────

export interface StampRegistryData {
  fundName: string;
  gpName: string;
  stampPng: Buffer; // 필수 — 인감 미등록 시 호출 X
  stampShape: 'square' | 'circle';
  registeredAt: Date;
}

export async function renderStampRegistry(data: StampRegistryData): Promise<Buffer> {
  const ctx = await createCtx(data.stampPng);
  const page = ctx.doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 50;
  let y = height - margin;

  page.drawText('조합인감등록부', { x: width / 2 - 55, y, size: 20, font: ctx.bold });
  y -= 50;

  page.drawText(`조합명: ${data.fundName}`, { x: margin, y, size: 12, font: ctx.reg });
  y -= 22;
  page.drawText(`업무집행조합원: ${data.gpName}`, { x: margin, y, size: 12, font: ctx.reg });
  y -= 22;
  page.drawText(`인감 모양: ${data.stampShape === 'square' ? '네모' : '동그라미'}`, {
    x: margin, y, size: 12, font: ctx.reg,
  });
  y -= 22;
  page.drawText(`등록일: ${fmtDate(data.registeredAt)}`, { x: margin, y, size: 12, font: ctx.reg });
  y -= 40;

  page.drawText('— 등록 인감 —', { x: margin, y, size: 11, font: ctx.bold });
  y -= 16;

  if (ctx.stamp) {
    const stampSize = 140;
    page.drawImage(ctx.stamp, {
      x: width / 2 - stampSize / 2,
      y: y - stampSize,
      width: stampSize,
      height: stampSize,
    });
    y -= stampSize + 30;
  }

  page.drawText('위 인감을 본 조합의 인감으로 등록합니다.', { x: margin, y, size: 11, font: ctx.reg });
  y -= 22;
  page.drawText('— 별도 등기 불요 (KBAN 매뉴얼 p.5) —', {
    x: margin, y, size: 10, font: ctx.reg, color: rgb(0.4, 0.4, 0.4),
  });

  const bytes = await ctx.doc.save();
  return Buffer.from(bytes);
}
