/**
 * Utility to generate and render official agency stamps (cachets) for Coumba Fonde Immo.
 * Supports both automatic vector-quality canvas digital stamps and custom uploaded rubber stamp images.
 */

import { jsPDF } from 'jspdf';

export interface StampOptions {
  agencyName?: string;
  subtitle?: string;
  managerTitle?: string;
  city?: string;
  phone?: string;
  rccm?: string;
  ninea?: string;
  date?: string;
  color?: string;
  includeSignature?: boolean;
  tiltAngle?: number;
  customStampImage?: string;
}

export interface PaidStampOptions {
  text?: string;
  agencyName?: string;
  rccm?: string;
  ninea?: string;
  phone?: string;
  date?: string;
  color?: string;
  tiltAngle?: number;
  subText?: string;
  customPaidStampImage?: string;
}

const STORAGE_KEY_CUSTOM_STAMP = 'cf_agency_custom_stamp';
const STORAGE_KEY_CUSTOM_PAID_STAMP = 'cf_agency_custom_paid_stamp';

/**
 * Retrieves custom uploaded stamp if present
 */
export const getCustomStampImage = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY_CUSTOM_STAMP);
  } catch {
    return null;
  }
};

/**
 * Saves or deletes custom uploaded stamp
 */
export const setCustomStampImage = (dataUrl: string | null): void => {
  try {
    if (dataUrl) {
      localStorage.setItem(STORAGE_KEY_CUSTOM_STAMP, dataUrl);
    } else {
      localStorage.removeItem(STORAGE_KEY_CUSTOM_STAMP);
    }
  } catch (e) {
    console.error('Failed to save custom stamp to localStorage', e);
  }
};

/**
 * Retrieves custom uploaded PAYE stamp if present
 */
export const getCustomPaidStampImage = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY_CUSTOM_PAID_STAMP);
  } catch {
    return null;
  }
};

/**
 * Saves or deletes custom uploaded PAYE stamp
 */
export const setCustomPaidStampImage = (dataUrl: string | null): void => {
  try {
    if (dataUrl) {
      localStorage.setItem(STORAGE_KEY_CUSTOM_PAID_STAMP, dataUrl);
    } else {
      localStorage.removeItem(STORAGE_KEY_CUSTOM_PAID_STAMP);
    }
  } catch (e) {
    console.error('Failed to save custom paid stamp to localStorage', e);
  }
};

/**
 * Generates an authentic, high-resolution official agency stamp as a PNG Data URL
 * Exactly conforming to:
 * COUMBA FONDE IMMO
 * RC : SN-DKR.2014-A-193003
 * NINEA : 005265071
 * Tél : +221 551 96 83
 */
export const generateOfficialStampDataUrl = (options?: StampOptions): string => {
  // Check if custom stamp exists
  const custom = options?.customStampImage || getCustomStampImage();
  if (custom) {
    return custom;
  }

  const canvas = document.createElement('canvas');
  const size = 800;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const stampColor = options?.color || '#0e327a'; // Authentic deep official stamp blue

  ctx.save();

  // Apply slight authentic tilt (e.g. -2 degrees)
  const tiltDeg = options?.tiltAngle !== undefined ? options?.tiltAngle : -2;
  if (tiltDeg !== 0) {
    ctx.translate(cx, cy);
    ctx.rotate((tiltDeg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  // --- 1. Outer Double Circular Rings ---
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 370, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(cx, cy, 350, 0, Math.PI * 2);
  ctx.stroke();

  // --- 2. Inner Double Rings ---
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  // --- 3. Top Curved Text: COUMBA FONDE IMMO ---
  const topText = (options?.agencyName || '★ COUMBA FONDE IMMO ★').toUpperCase();
  ctx.fillStyle = stampColor;
  ctx.font = '900 33px "Times New Roman", Times, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  drawTextOnTopArc(ctx, topText, cx, cy, 298, Math.PI * 1.08, Math.PI * 1.92);

  // --- 4. Bottom Curved Text: RC : SN-DKR.2014-A-193003 • NINEA : 005265071 ---
  const rccmText = options?.rccm || 'RC : SN-DKR.2014-A-193003';
  const nineaText = options?.ninea || 'NINEA : 005265071';
  const bottomText = `★ ${rccmText}  •  ${nineaText} ★`.toUpperCase();
  ctx.font = 'bold 21px "Times New Roman", Times, Georgia, serif';

  drawTextOnBottomArc(ctx, bottomText, cx, cy, 298, Math.PI * 0.94, Math.PI * 0.06);

  // --- 5. Center Core Details ---
  ctx.font = 'bold 18px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('CITÉ GABON - BP 733 RUFISQUE', cx, cy - 112);
  
  const phoneText = options?.phone || '+221 551 96 83';
  ctx.font = 'bold 21px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText(`TÉL : ${phoneText}`, cx, cy - 82);

  // Central Box / Banner for "LA GÉRANTE"
  const boxWidth = 320;
  const boxHeight = 58;
  const boxX = cx - boxWidth / 2;
  const boxY = cy - 29;

  ctx.lineWidth = 2.8;
  ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(boxX + 4, boxY + 4, boxWidth - 8, boxHeight - 8);

  ctx.font = '900 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const managerTitle = (options?.managerTitle || 'LA GÉRANTE').toUpperCase();
  ctx.fillText(managerTitle, cx, cy + 1);

  // Bottom Center Text
  ctx.font = 'bold 17px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('RÉPUBLIQUE DU SÉNÉGAL', cx, cy + 62);
  ctx.fillText('RUFISQUE - DAKAR', cx, cy + 88);

  if (options?.date) {
    ctx.font = 'italic bold 16px "Times New Roman", serif';
    ctx.fillText(`Le : ${options.date}`, cx, cy + 118);
  }

  // --- 6. Realistic Agency Signature Flourish ---
  if (options?.includeSignature !== false) {
    ctx.save();
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Signature swoops across the central manager box
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy + 24);
    ctx.bezierCurveTo(cx - 105, cy - 45, cx - 80, cy - 50, cx - 68, cy - 6);
    ctx.bezierCurveTo(cx - 55, cy - 35, cx - 35, cy - 30, cx - 22, cy + 8);
    ctx.bezierCurveTo(cx - 10, cy - 2, cx + 5, cy - 18, cx + 22, cy - 10);
    ctx.bezierCurveTo(cx + 35, cy + 4, cx + 48, cy - 28, cx + 72, cy - 22);
    ctx.bezierCurveTo(cx + 90, cy - 14, cx + 105, cy - 48, cx + 85, cy - 56);
    ctx.bezierCurveTo(cx + 65, cy - 50, cx + 58, cy - 12, cx + 72, cy + 16);
    ctx.bezierCurveTo(cx + 25, cy + 34, cx - 90, cy + 38, cx - 140, cy + 28);
    ctx.bezierCurveTo(cx - 100, cy + 35, cx + 50, cy + 35, cx + 135, cy + 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - 25, cy + 44, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy + 44, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  return canvas.toDataURL('image/png');
};

/**
 * Generates an authentic, high-resolution rubber ink stamp marked "PAYÉ"
 * as a PNG Data URL. Features realistic double border, clear RC/NINEA mentions, and agency branding.
 */
export const generatePaidStampDataUrl = (options?: PaidStampOptions): string => {
  const custom = options?.customPaidStampImage || getCustomPaidStampImage();
  if (custom) {
    return custom;
  }

  const canvas = document.createElement('canvas');
  const width = 700;
  const height = 320;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  // Authentic vivid crimson stamp red
  const stampColor = options?.color || '#ba141a';

  ctx.save();

  // Apply tilt for realistic stamped impression (-6 degrees by default)
  const tiltDeg = options?.tiltAngle !== undefined ? options?.tiltAngle : -6;
  if (tiltDeg !== 0) {
    ctx.translate(cx, cy);
    ctx.rotate((tiltDeg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  const padX = 24;
  const padY = 20;
  const rectW = width - padX * 2;
  const rectH = height - padY * 2;
  const radius = 18;

  // 1. Outer thick rounded rectangle
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 7;
  drawRoundedRect(ctx, padX, padY, rectW, rectH, radius);
  ctx.stroke();

  // 2. Inner thinner rounded rectangle
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, padX + 9, padY + 9, rectW - 18, rectH - 18, radius - 4);
  ctx.stroke();

  // 3. Top Banner: COUMBA FONDE IMMO
  const agencyName = (options?.agencyName || 'COUMBA FONDE IMMO').toUpperCase();
  ctx.fillStyle = stampColor;
  ctx.font = '900 26px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ ${agencyName} ★`, cx, padY + 32);

  // 4. Legal line: RC & NINEA
  const rccmText = options?.rccm || 'RC : SN-DKR.2014-A-193003';
  const nineaText = options?.ninea || 'NINEA : 005265071';
  ctx.font = 'bold 16px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText(`${rccmText}   •   ${nineaText}`, cx, padY + 58);

  // Divider line under legal info
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 230, padY + 76);
  ctx.lineTo(cx + 230, padY + 76);
  ctx.stroke();

  // 5. Center Main Word: P A Y É
  const mainWord = (options?.text || 'P A Y É').toUpperCase();
  ctx.font = '900 84px "Impact", "Arial Black", "Helvetica Neue", sans-serif';
  ctx.fillText(mainWord, cx, cy + 18);

  // Divider line above bottom text
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 230, cy + 74);
  ctx.lineTo(cx + 230, cy + 74);
  ctx.stroke();

  // 6. Bottom Line: Date and Phone
  const dateStr = options?.date !== undefined ? options.date : new Date().toLocaleDateString('fr-FR');
  const phoneText = options?.phone || '+221 551 96 83';
  const subText = options?.subText || (dateStr ? `ACQUITTÉ LE : ${dateStr}   •   TÉL : ${phoneText}` : `TÉL : ${phoneText}`);
  ctx.font = 'bold 18px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText(subText.toUpperCase(), cx, padY + rectH - 24);

  ctx.restore();

  return canvas.toDataURL('image/png');
};

/**
 * Helper to draw a rounded rectangle path
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws text smoothly along the top arc (clockwise)
 */
function drawTextOnTopArc(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
) {
  const len = text.length;
  if (len === 0) return;

  const totalAngle = endAngle - startAngle;
  const angleStep = totalAngle / (len - 1);

  for (let i = 0; i < len; i++) {
    const char = text[i];
    const angle = startAngle + i * angleStep;
    ctx.save();
    ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }
}

/**
 * Draws text along the bottom arc (upright and readable from left to right)
 */
function drawTextOnBottomArc(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
) {
  const len = text.length;
  if (len === 0) return;

  const totalAngle = endAngle - startAngle;
  const angleStep = totalAngle / (len - 1);

  for (let i = 0; i < len; i++) {
    const char = text[i];
    const angle = startAngle + i * angleStep;
    ctx.save();
    ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
    ctx.rotate(angle - Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }
}

/**
 * Renders the official stamp on a jsPDF document at the given coordinates
 */
export const drawOfficialStampOnPDF = (
  doc: jsPDF,
  x: number,
  y: number,
  width: number = 36,
  height: number = 36,
  options?: StampOptions
) => {
  try {
    const stampDataUrl = generateOfficialStampDataUrl(options);
    if (!stampDataUrl) return;

    doc.addImage(stampDataUrl, 'PNG', x, y, width, height, undefined, 'FAST');
  } catch (error) {
    console.error('Error drawing official stamp on PDF:', error);
  }
};

/**
 * Renders the authentic PAYÉ rubber stamp on a jsPDF document at the given coordinates
 */
export const drawPaidStampOnPDF = (
  doc: jsPDF,
  x: number,
  y: number,
  width: number = 42,
  height: number = 20,
  options?: PaidStampOptions
) => {
  try {
    const stampDataUrl = generatePaidStampDataUrl(options);
    if (!stampDataUrl) return;

    doc.addImage(stampDataUrl, 'PNG', x, y, width, height, undefined, 'FAST');
  } catch (error) {
    console.error('Error drawing PAYÉ stamp on PDF:', error);
  }
};

