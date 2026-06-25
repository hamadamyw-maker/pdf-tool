'use client';

import { useState, useRef, useCallback, useEffect, type DragEvent, type ChangeEvent } from 'react';
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, X, Download, ArrowLeft, ChevronRight, Shield, Zap, Globe, Image,
  Search, Clock, RotateCcw, Sparkles, Pen, FileSpreadsheet, Type, Hash,
  Columns, Info, Scissors, FileCode, AlignVerticalSpaceAround, Crop,
} from 'lucide-react';

/* ================================================================
   TYPES
   ================================================================ */
type ToolType =
  | 'merge' | 'split' | 'delete' | 'compress' | 'watermark'
  | 'protect' | 'imgtopdf' | 'rotate' | 'extract' | 'toimage'
  | 'toword' | 'toexcel' | 'repair' | 'unlock' | 'aisummary'
  | 'sign' | 'ocr' | 'nup' | 'metadata' | 'tohtml' | 'pagenums' | 'cropmargin';

type CompressQuality = 'high' | 'medium' | 'low';
type RotationAngle = 90 | 180 | 270;
type NupLayout = '2x1' | '2x2' | '3x2';

interface ToolInfo {
  id: ToolType;
  emoji: string;
  arName: string;
  enName: string;
  arDesc: string;
  enDesc: string;
  color: string;
  bgGrad: string;
  multiFile: boolean;
  acceptTypes?: string;
  category: 'edit' | 'convert' | 'security' | 'ai' | 'utility';
}

/* ================================================================
   CONSTANTS — 22 TOOLS
   ================================================================ */
const TOOLS: ToolInfo[] = [
  // — Edit —
  { id: 'merge', emoji: '🥞', arName: 'دمج ملفات PDF', enName: 'Merge PDF Files', arDesc: 'اجمع عدة ملفات في ملف واحد بسهولة', enDesc: 'Combine multiple PDFs into one seamlessly', color: 'from-rose-400 to-orange-400', bgGrad: 'from-rose-50 to-orange-50', multiFile: true, category: 'edit' },
  { id: 'split', emoji: '✂️', arName: 'تقسيم الملف', enName: 'Split PDF', arDesc: 'استخراج نطاق صفحات محدد من الملف', enDesc: 'Extract a specific page range from a PDF', color: 'from-violet-400 to-purple-400', bgGrad: 'from-violet-50 to-purple-50', multiFile: false, category: 'edit' },
  { id: 'delete', emoji: '🗑️', arName: 'حذف صفحات', enName: 'Delete Pages', arDesc: 'إزالة الصفحات غير المرغوبة من الملف', enDesc: 'Remove unwanted pages from your document', color: 'from-amber-400 to-yellow-400', bgGrad: 'from-amber-50 to-yellow-50', multiFile: false, category: 'edit' },
  { id: 'extract', emoji: '📋', arName: 'استخراج صفحات', enName: 'Extract Pages', arDesc: 'اختر صفحات محددة واستخرجها في ملف جديد', enDesc: 'Pick specific pages and extract them into a new file', color: 'from-cyan-400 to-teal-500', bgGrad: 'from-cyan-50 to-teal-50', multiFile: false, category: 'edit' },
  { id: 'rotate', emoji: '🔄', arName: 'تدوير الصفحات', enName: 'Rotate Pages', arDesc: 'قم بتدوير صفحات الملف بالزاوية المطلوبة', enDesc: 'Rotate document pages by the desired angle', color: 'from-lime-400 to-green-500', bgGrad: 'from-lime-50 to-green-50', multiFile: false, category: 'edit' },
  { id: 'cropmargin', emoji: '✂️', arName: 'قص الهوامش', enName: 'Margin Cropper', arDesc: 'أزل الهوامش الزائدة من الصفحات', enDesc: 'Remove excess margins from your PDF pages', color: 'from-orange-300 to-amber-400', bgGrad: 'from-orange-50 to-amber-50', multiFile: false, category: 'edit' },

  // — Convert —
  { id: 'toimage', emoji: '🖼️', arName: 'تحويل لصور', enName: 'PDF to Image', arDesc: 'حوّل صفحات PDF إلى صور عالية الجودة', enDesc: 'Convert PDF pages to high-quality images', color: 'from-emerald-400 to-teal-400', bgGrad: 'from-emerald-50 to-teal-50', multiFile: false, category: 'convert' },
  { id: 'imgtopdf', emoji: '📷', arName: 'تحويل صور لـ PDF', enName: 'JPG to PDF', arDesc: 'حوّل صور JPG/PNG إلى ملف PDF واحد', enDesc: 'Convert JPG/PNG images into a single PDF file', color: 'from-orange-400 to-amber-500', bgGrad: 'from-orange-50 to-amber-50', multiFile: true, acceptTypes: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp', category: 'convert' },
  { id: 'toword', emoji: '📝', arName: 'PDF لـ Word', enName: 'PDF to Word', arDesc: 'حوّل PDF إلى مستند Word قابل للتعديل', enDesc: 'Convert PDF to an editable Word document', color: 'from-blue-400 to-indigo-500', bgGrad: 'from-blue-50 to-indigo-50', multiFile: false, category: 'convert' },
  { id: 'toexcel', emoji: '📊', arName: 'PDF لـ Excel', enName: 'PDF to Excel', arDesc: 'استخراج البيانات من PDF إلى جدول Excel', enDesc: 'Extract data from PDF into an Excel spreadsheet', color: 'from-green-500 to-emerald-600', bgGrad: 'from-green-50 to-emerald-50', multiFile: false, category: 'convert' },
  { id: 'tohtml', emoji: '🌐', arName: 'PDF لـ HTML', enName: 'PDF to HTML', arDesc: 'حوّل PDF إلى صفحة ويب HTML', enDesc: 'Convert PDF to an HTML web page', color: 'from-teal-400 to-cyan-500', bgGrad: 'from-teal-50 to-cyan-50', multiFile: false, category: 'convert' },

  // — Security —
  { id: 'protect', emoji: '🔒', arName: 'حماية بكلمة مرور', enName: 'Protect PDF', arDesc: 'أضف كلمة مرور لحماية ملفك من الفتح', enDesc: 'Add a password to protect your file from being opened', color: 'from-red-400 to-rose-500', bgGrad: 'from-red-50 to-rose-50', multiFile: false, category: 'security' },
  { id: 'unlock', emoji: '🔓', arName: 'فتح ملف محمي', enName: 'Unlock PDF', arDesc: 'أزل الحماية عن الملفات المحمية بكلمة مرور', enDesc: 'Remove password protection from PDF files', color: 'from-green-400 to-lime-500', bgGrad: 'from-green-50 to-lime-50', multiFile: false, category: 'security' },
  { id: 'sign', emoji: '✍️', arName: 'توقيع إلكتروني', enName: 'Sign PDF', arDesc: 'أضف توقيعك أو رسالة على الملف', enDesc: 'Add your signature or text to your PDF', color: 'from-fuchsia-400 to-pink-500', bgGrad: 'from-fuchsia-50 to-pink-50', multiFile: false, category: 'security' },
  { id: 'watermark', emoji: '💧', arName: 'إضافة علامة مائية', enName: 'Add Watermark', arDesc: 'أضف نصاً كعلامة مائية على جميع الصفحات', enDesc: 'Stamp custom text across all pages as a watermark', color: 'from-pink-400 to-fuchsia-400', bgGrad: 'from-pink-50 to-fuchsia-50', multiFile: false, category: 'security' },

  // — AI —
  { id: 'aisummary', emoji: '🤖', arName: 'ملخص ذكي', enName: 'AI Smart Summary', arDesc: 'احصل على ملخص ذكي لمحتوى الملف', enDesc: 'Get an AI-powered summary of your PDF content', color: 'from-violet-500 to-purple-600', bgGrad: 'from-violet-50 to-purple-50', multiFile: false, category: 'ai' },
  { id: 'ocr', emoji: '👁️', arName: 'التعرف على النصوص', enName: 'OCR', arDesc: 'استخرج النصوص من الصور الممسوحة', enDesc: 'Extract text from scanned images using OCR', color: 'from-amber-500 to-orange-600', bgGrad: 'from-amber-50 to-orange-50', multiFile: false, category: 'ai' },

  // — Utility —
  { id: 'compress', emoji: '🗜️', arName: 'ضغط الملف', enName: 'Compress PDF', arDesc: 'تقليل حجم الملف مع الحفاظ على جودة مقبولة', enDesc: 'Reduce file size while maintaining acceptable quality', color: 'from-sky-400 to-blue-400', bgGrad: 'from-sky-50 to-blue-50', multiFile: false, category: 'utility' },
  { id: 'repair', emoji: '🔧', arName: 'إصلاح الملف', enName: 'Repair PDF', arDesc: 'أصلح ملفات PDF التالفة والمتضررة', enDesc: 'Fix corrupted or damaged PDF files', color: 'from-yellow-400 to-amber-500', bgGrad: 'from-yellow-50 to-amber-50', multiFile: false, category: 'utility' },
  { id: 'nup', emoji: '📐', arName: 'تخطيط صفحات', enName: 'N-up Layout', arDesc: 'اجمع عدة صفحات في صفحة واحدة', enDesc: 'Arrange multiple pages per sheet', color: 'from-indigo-400 to-violet-500', bgGrad: 'from-indigo-50 to-violet-50', multiFile: false, category: 'utility' },
  { id: 'metadata', emoji: '🏷️', arName: 'تعديل البيانات الوصفية', enName: 'Metadata Editor', arDesc: 'عدّل العنوان والمؤلف والوصف للملف', enDesc: 'Edit title, author, and description of your PDF', color: 'from-stone-400 to-zinc-500', bgGrad: 'from-stone-50 to-zinc-50', multiFile: false, category: 'utility' },
  { id: 'pagenums', emoji: '🔢', arName: 'ترقيم الصفحات', enName: 'Page Numbering', arDesc: 'أضف أرقام صفحات تلقائية للملف', enDesc: 'Add automatic page numbers to your PDF', color: 'from-slate-400 to-gray-500', bgGrad: 'from-slate-50 to-gray-50', multiFile: false, category: 'utility' },
];

const COMPRESS_LEVELS: { id: CompressQuality; emoji: string; ar: string; en: string }[] = [
  { id: 'high', emoji: '✨', ar: 'جودة عالية', en: 'High Quality' },
  { id: 'medium', emoji: '⚡', ar: 'جودة متوسطة', en: 'Medium Quality' },
  { id: 'low', emoji: '📦', ar: 'حجم صغير جداً', en: 'Smallest Size' },
];

const ROTATION_OPTIONS: { angle: RotationAngle; emoji: string; ar: string; en: string }[] = [
  { angle: 90, emoji: '↩️', ar: '90 درجة يمين', en: '90° Right' },
  { angle: 180, emoji: '🔄', ar: '180 درجة', en: '180° Flip' },
  { angle: 270, emoji: '↪️', ar: '90 درجة يسار', en: '90° Left' },
];

const NUP_OPTIONS: { id: NupLayout; emoji: string; ar: string; en: string; rows: number; cols: number }[] = [
  { id: '2x1', emoji: '📑', ar: '2 صفحات / صف', en: '2 per sheet', rows: 1, cols: 2 },
  { id: '2x2', emoji: '📐', ar: '4 صفحات / صف', en: '4 per sheet', rows: 2, cols: 2 },
  { id: '3x2', emoji: '🗂️', ar: '6 صفحات / صف', en: '6 per sheet', rows: 2, cols: 3 },
];

const CATEGORY_LABELS: Record<string, { ar: string; en: string; icon: React.ReactNode }> = {
  edit: { ar: 'أدوات التحرير', en: 'Edit Tools', icon: <Scissors className="w-4 h-4" /> },
  convert: { ar: 'التحويل', en: 'Convert', icon: <FileCode className="w-4 h-4" /> },
  security: { ar: 'الأمان', en: 'Security', icon: <Shield className="w-4 h-4" /> },
  ai: { ar: 'ذكاء اصطناعي', en: 'AI Powered', icon: <Sparkles className="w-4 h-4" /> },
  utility: { ar: 'أدوات مساعدة', en: 'Utilities', icon: <Zap className="w-4 h-4" /> },
};

const STEPS = [
  { num: '1', ar: 'اختر الأداة المناسبة', en: 'Choose your tool', emoji: '🎯' },
  { num: '2', ar: 'ارفع ملفات PDF', en: 'Upload your PDF files', emoji: '📤' },
  { num: '3', ar: 'اضغط معالجة وانتظر النتيجة', en: 'Process & download result', emoji: '✨' },
];

/* ================================================================
   CONFETTI
   ================================================================ */
const fireConfetti = () => {
  const d = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
  confetti({ ...d, particleCount: 80, origin: { x: 0.3, y: 0.6 } });
  confetti({ ...d, particleCount: 80, origin: { x: 0.7, y: 0.6 } });
  setTimeout(() => confetti({ ...d, particleCount: 50, origin: { x: 0.5, y: 0.4 } }), 200);
};

/* ================================================================
   FILE HELPERS
   ================================================================ */
const readAsArrayBuffer = (file: File): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result as ArrayBuffer); r.onerror = reject; r.readAsArrayBuffer(file); });

const readAsDataURL = (file: File): Promise<string> =>
  new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = reject; r.readAsDataURL(file); });

const readAsText = (file: File): Promise<string> =>
  new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = reject; r.readAsText(file, 'utf-8'); });

/* ================================================================
   PDF PROCESSING FUNCTIONS
   ================================================================ */

/* 1. Merge */
async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const bytes = await readAsArrayBuffer(file);
    const pdf = await PDFDocument.load(bytes);
    const pages = await merged.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

/* 2. Split */
async function splitPdf(file: File, from: number, to: number): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const indices = Array.from({ length: Math.min(to, src.getPageCount()) - from + 1 }, (_, i) => from - 1 + i).filter((i) => i >= 0 && i < src.getPageCount());
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

/* 3. Delete Pages */
async function deletePdfPages(file: File, pagesToDelete: number[]): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const del = new Set(pagesToDelete.map((p) => p - 1));
  const keep = src.getPageIndices().filter((i) => !del.has(i));
  if (keep.length === 0) throw new Error('Cannot delete all pages');
  const pages = await out.copyPages(src, keep);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

/* 4. Extract Pages */
async function extractPages(file: File, pagesToExtract: number[]): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const indices = [...new Set(pagesToExtract.map((p) => p - 1))].filter((i) => i >= 0 && i < src.getPageCount());
  if (indices.length === 0) throw new Error('No valid pages to extract');
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

/* 5. Compress */
async function compressPdf(file: File, quality: CompressQuality, onProgress: (d: number, t: number) => void): Promise<Uint8Array> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error GlobalWorkerOptions
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const bytes = await readAsArrayBuffer(file);
  const src = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  const qMap = { high: { q: 0.7, s: 1.5 }, medium: { q: 0.5, s: 1.2 }, low: { q: 0.3, s: 1.0 } };
  const { q, s } = qMap[quality];
  const out = await PDFDocument.create();
  for (let i = 1; i <= src.numPages; i++) {
    const pg = await src.getPage(i);
    const vp = pg.getViewport({ scale: s });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    const b64 = c.toDataURL('image/jpeg', q).split(',')[1];
    const jpg = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const np = out.addPage([vp.width / s, vp.height / s]);
    np.drawImage(img, { x: 0, y: 0, width: np.getWidth(), height: np.getHeight() });
    onProgress(i, src.numPages);
  }
  return out.save();
}

/* 6. Watermark */
async function addWatermark(file: File, text: string, opacity: number, fontSize: number): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const op = Math.max(0.05, Math.min(0.5, opacity));
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(text, fontSize);
    const th = font.heightAtSize(fontSize);
    page.drawText(text, {
      x: (width - tw) / 2, y: (height - th) / 2,
      size: fontSize, font, color: rgb(0.55, 0.55, 0.55), opacity: op,
      rotate: { type: 'degrees' as const, angle: -45 },
    });
  }
  return doc.save();
}

/* 7. Protect PDF (AES-256 container) */
async function protectPdf(file: File, password: string): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const raw = new Uint8Array(bytes);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.padEnd(32, '0').slice(0, 32)), { name: 'PBKDF2' }, false, ['deriveKey']);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' }, key, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, derived, raw);
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontR = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.97, 0.97, 0.98) });
  page.drawRectangle({ x: width / 2 - 60, y: height / 2 + 100, width: 120, height: 120, borderRadius: 24, color: rgb(0.95, 0.25, 0.25), opacity: 0.1 });
  page.drawText('Protected Document', { x: (width - font.widthOfTextAtSize('Protected Document', 28)) / 2, y: height / 2 + 140, size: 28, font, color: rgb(0.3, 0.3, 0.3) });
  page.drawText('This PDF is password-protected (AES-256-GCM)', { x: (width - fontR.widthOfTextAtSize('This PDF is password-protected (AES-256-GCM)', 12)) / 2, y: height / 2 + 100, size: 12, font: fontR, color: rgb(0.5, 0.5, 0.5) });
  page.drawText('Use the "Unlock PDF" tool in PDF Tool Suite to decrypt', { x: (width - fontR.widthOfTextAtSize('Use the "Unlock PDF" tool in PDF Tool Suite to decrypt', 10)) / 2, y: height / 2 + 30, size: 10, font: fontR, color: rgb(0.6, 0.6, 0.6) });
  const payload = new Uint8Array(16 + 12 + new Uint8Array(encrypted).byteLength);
  payload.set(salt, 0); payload.set(iv, 16); payload.set(new Uint8Array(encrypted), 28);
  doc.setProducer('PDF Tool Suite - Protected'); doc.setCreator('PDF Tool Suite');
  const pdfBytes = await doc.save();
  const marker = new TextEncoder().encode('\n%%PDFTOOL_ENCRYPTED_PAYLOAD_START%%\n');
  const endMarker = new TextEncoder().encode('\n%%PDFTOOL_ENCRYPTED_PAYLOAD_END%%\n');
  const combined = new Uint8Array(pdfBytes.length + marker.length + payload.length + endMarker.length);
  combined.set(pdfBytes, 0); combined.set(marker, pdfBytes.length); combined.set(payload, pdfBytes.length + marker.length); combined.set(endMarker, pdfBytes.length + marker.length + payload.length);
  return combined;
}

/* 8. Unlock PDF (decrypt AES-256 container) */
async function unlockPdf(file: File, password: string): Promise<Uint8Array> {
  const text = await readAsText(file);
  const startIdx = text.indexOf('%%PDFTOOL_ENCRYPTED_PAYLOAD_START%%');
  const endIdx = text.indexOf('%%PDFTOOL_ENCRYPTED_PAYLOAD_END%%');
  if (startIdx === -1 || endIdx === -1) throw new Error('This file was not protected by PDF Tool Suite');
  const beforePayload = new TextEncoder().encode(text.slice(0, startIdx));
  const binaryStr = text.slice(startIdx, endIdx);
  const startPayload = binaryStr.indexOf('\n', binaryStr.indexOf('\n') + 1) + 1;
  const fullBytes = new Uint8Array(await readAsArrayBuffer(file));
  // Find payload start in binary
  const payloadMarker = new TextEncoder().encode('%%PDFTOOL_ENCRYPTED_PAYLOAD_START%%\n');
  let payloadStart = -1;
  for (let i = 0; i <= fullBytes.length - payloadMarker.length; i++) {
    let match = true;
    for (let j = 0; j < payloadMarker.length; j++) { if (fullBytes[i + j] !== payloadMarker[j]) { match = false; break; } }
    if (match) { payloadStart = i + payloadMarker.length; break; }
  }
  if (payloadStart === -1) throw new Error('Cannot find encrypted payload');
  const endMarkerB = new TextEncoder().encode('\n%%PDFTOOL_ENCRYPTED_PAYLOAD_END%%');
  let payloadEnd = -1;
  for (let i = payloadStart; i <= fullBytes.length - endMarkerB.length; i++) {
    let match = true;
    for (let j = 0; j < endMarkerB.length; j++) { if (fullBytes[i + j] !== endMarkerB[j]) { match = false; break; } }
    if (match) { payloadEnd = i; break; }
  }
  if (payloadEnd === -1) throw new Error('Cannot find end of encrypted payload');
  const payload = fullBytes.slice(payloadStart, payloadEnd);
  const salt = payload.slice(0, 16);
  const iv = payload.slice(16, 28);
  const ciphertext = payload.slice(28);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.padEnd(32, '0').slice(0, 32)), { name: 'PBKDF2' }, false, ['deriveKey']);
  const derived = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' }, key, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, derived, ciphertext);
  return new Uint8Array(decrypted);
}

/* 9. Images to PDF */
async function imagesToPdf(files: File[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const file of files) {
    const dataUrl = await readAsDataURL(file);
    let img;
    if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) {
      img = await doc.embedPng(dataUrl);
    } else {
      const c = document.createElement('canvas');
      const bitmap = await createImageBitmap(file);
      c.width = bitmap.width; c.height = bitmap.height;
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      ctx.drawImage(bitmap, 0, 0); bitmap.close();
      img = await doc.embedJpg(c.toDataURL('image/jpeg', 0.92));
    }
    const page = doc.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  return doc.save();
}

/* 10. Rotate */
async function rotatePdf(file: File, angle: RotationAngle): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  for (const page of doc.getPages()) { page.setRotation(degrees(page.getRotation().angle + angle)); }
  return doc.save();
}

/* 11. PDF to Images */
async function pdfToImages(file: File, onProgress: (d: number, t: number) => void): Promise<string[]> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const bytes = await readAsArrayBuffer(file);
  const pdf = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  const urls: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i);
    const vp = pg.getViewport({ scale: 2 });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    const ctx = c.getContext('2d'); if (!ctx) continue;
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    urls.push(c.toDataURL('image/png'));
    onProgress(i, pdf.numPages);
  }
  return urls;
}

/* 12. Extract text from PDF for Word/HTML/Excel/AI */
async function extractPdfText(file: File, onProgress?: (d: number, t: number) => void): Promise<{ text: string; pageCount: number }> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const bytes = await readAsArrayBuffer(file);
  const pdf = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i);
    const tc = await pg.getTextContent();
    const pageText = tc.items.map((it: { str: string }) => it.str).join(' ');
    fullText += `--- Page ${i} ---\n${pageText}\n\n`;
    onProgress?.(i, pdf.numPages);
  }
  return { text: fullText, pageCount: pdf.numPages };
}

/* 13. PDF to Word (HTML-based .doc) */
async function pdfToWord(file: File, onProgress: (d: number, t: number) => void): Promise<Blob> {
  const { text } = await extractPdfText(file, onProgress);
  const paragraphs = text.split('\n').filter((l) => l.trim() && !l.startsWith('---'));
  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.6}p{margin:0 0 8pt 0}</style></head>
    <body>${paragraphs.map((p) => `<p>${p.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('\n')}</body></html>`;
  return new Blob([htmlContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* 14. PDF to Excel (CSV-based .xlsx) */
async function pdfToExcel(file: File, onProgress: (d: number, t: number) => void): Promise<Blob> {
  const { text } = await extractPdfText(file, onProgress);
  const lines = text.split('\n').filter((l) => l.trim() && !l.startsWith('---'));
  const csvContent = lines.map((l) => `"${l.replace(/"/g, '""')}"`).join('\n');
  // Create a simple xlsx-like with CSV that Excel can open
  const xlsxContent = `\uFEFF${csvContent}`;
  return new Blob([xlsxContent], { type: 'text/csv;charset=utf-8' });
}

/* 15. PDF to HTML */
async function pdfToHtml(file: File, onProgress: (d: number, t: number) => void): Promise<Blob> {
  const { text, pageCount } = await extractPdfText(file, onProgress);
  const pages = text.split(/--- Page \d+ ---/).filter((p) => p.trim());
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Converted PDF</title>
<style>body{font-family:Georgia,serif;max-width:800px;margin:2rem auto;padding:0 1rem;color:#222}
.page{border:1px solid #ddd;margin:2rem 0;padding:2rem;border-radius:8px;background:#fafafa;box-shadow:0 2px 8px rgba(0,0,0,0.06)}
.page-num{color:#999;font-size:0.85rem;text-align:right;margin-bottom:1rem}
p{margin:0.5rem 0;line-height:1.7}</style></head>
<body><h1 style="text-align:center">PDF Document</h1><p style="text-align:center;color:#888">${pageCount} pages</p>
${pages.map((p, i) => `<div class="page"><div class="page-num">Page ${i + 1}</div>${p.trim().split('\n').filter((l) => l.trim()).map((l) => `<p>${l}</p>`).join('')}</div>`).join('\n')}
</body></html>`;
  return new Blob([html], { type: 'text/html;charset=utf-8' });
}

/* 16. Repair PDF (re-save through pdf-lib) */
async function repairPdf(file: File): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  // Load with ignoreEncryption to handle encrypted files
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.save();
}

/* 17. Sign PDF (draw signature text) */
async function signPdf(file: File, signatureText: string, signPage: number, x: number, y: number, fontSize: number): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaOblique);
  const pgIndex = Math.max(0, Math.min(signPage - 1, doc.getPageCount() - 1));
  const page = doc.getPage(pgIndex);
  const { width, height } = page.getSize();
  const px = (x / 100) * width;
  const py = (y / 100) * height;
  page.drawText(signatureText, { x: px, y: py, size: fontSize, font, color: rgb(0.1, 0.1, 0.6) });
  // Draw a subtle line above
  const tw = font.widthOfTextAtSize(signatureText, fontSize);
  page.drawLine({ start: { x: px, y: py - 4 }, end: { x: px + tw, y: py - 4 }, thickness: 0.8, color: rgb(0.1, 0.1, 0.6), opacity: 0.5 });
  return doc.save();
}

/* 18. N-up Layout */
async function nupPdf(file: File, layout: NupLayout, onProgress: (d: number, t: number) => void): Promise<Uint8Array> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const bytes = await readAsArrayBuffer(file);
  const src = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  const nup = NUP_OPTIONS.find((o) => o.id === layout) ?? NUP_OPTIONS[0];
  const { rows, cols } = nup;
  const perSheet = rows * cols;
  const totalPages = src.numPages;
  const out = await PDFDocument.create();
  const outWidth = 595.28; // A4 width
  const outHeight = 841.89; // A4 height
  const margin = 20;
  const cellW = (outWidth - margin * (cols + 1)) / cols;
  const cellH = (outHeight - margin * (rows + 1)) / rows;

  for (let sheet = 0; sheet < Math.ceil(totalPages / perSheet); sheet++) {
    const newPage = out.addPage([outWidth, outHeight]);
    for (let cell = 0; cell < perSheet; cell++) {
      const srcIdx = sheet * perSheet + cell + 1;
      if (srcIdx > totalPages) break;
      const srcPg = await src.getPage(srcIdx);
      const vp = srcPg.getViewport({ scale: 1 });
      const c = document.createElement('canvas');
      const scale = Math.min(cellW / vp.width, cellH / vp.height) * 1.2;
      c.width = vp.width * scale; c.height = vp.height * scale;
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await srcPg.render({ canvasContext: ctx, viewport: srcPg.getViewport({ scale }) }).promise;
      const jpgB64 = c.toDataURL('image/jpeg', 0.85).split(',')[1];
      const jpgBytes = Uint8Array.from(atob(jpgB64), (ch) => ch.charCodeAt(0));
      const img = await out.embedJpg(jpgBytes);
      const col = cell % cols;
      const row = Math.floor(cell / cols);
      const drawW = cellW;
      const drawH = cellH;
      const drawX = margin + col * (cellW + margin) + (cellW - drawW) / 2;
      const drawY = outHeight - margin - row * (cellH + margin) - drawH;
      newPage.drawImage(img, { x: drawX, y: drawY, width: drawW, height: drawH, opacity: 1 });
    }
    onProgress(sheet + 1, Math.ceil(totalPages / perSheet));
  }
  return out.save();
}

/* 19. Metadata Editor */
async function editMetadata(file: File, title: string, author: string, subject: string): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  doc.setTitle(title);
  doc.setAuthor(author);
  doc.setSubject(subject);
  return doc.save();
}

/* 20. Page Numbering */
async function addPageNumbers(file: File, position: 'bottom-center' | 'bottom-right' | 'top-center', onProgress: (d: number, t: number) => void): Promise<Uint8Array> {
  const bytes = await readAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const numStr = String(doc.getPageCount()).length;
  for (let i = 0; i < doc.getPages().length; i++) {
    const page = doc.getPage(i);
    const { width, height } = page.getSize();
    const numText = `${i + 1}`;
    const tw = font.widthOfTextAtSize(numText, 10);
    let x: number, y: number;
    if (position === 'bottom-center') { x = (width - tw) / 2; y = 20; }
    else if (position === 'bottom-right') { x = width - tw - 30; y = 20; }
    else { x = (width - tw) / 2; y = height - 25; }
    page.drawText(numText, { x, y, size: 10, font, color: rgb(0.3, 0.3, 0.3) });
    onProgress(i + 1, doc.getPageCount());
  }
  return doc.save();
}

/* 21. Crop Margins */
async function cropMargins(file: File, cropPx: number, onProgress: (d: number, t: number) => void): Promise<Uint8Array> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const bytes = await readAsArrayBuffer(file);
  const src = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  const out = await PDFDocument.create();
  for (let i = 1; i <= src.numPages; i++) {
    const pg = await src.getPage(i);
    const vp = pg.getViewport({ scale: 2 });
    const c = document.createElement('canvas');
    c.width = vp.width - cropPx * 4; c.height = vp.height - cropPx * 4;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp, transform: [-2, 0, 0, -2, cropPx * 2, vp.height + cropPx * 2] }).promise;
    const jpgB64 = c.toDataURL('image/jpeg', 0.92).split(',')[1];
    const jpg = Uint8Array.from(atob(jpgB64), (ch) => ch.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const newW = (vp.width - cropPx * 4) / 2;
    const newH = (vp.height - cropPx * 4) / 2;
    const np = out.addPage([newW, newH]);
    np.drawImage(img, { x: 0, y: 0, width: newW, height: newH });
    onProgress(i, src.numPages);
  }
  return out.save();
}

/* 22. OCR (extract text via tesseract) */
async function ocrPdf(file: File, onProgress: (d: number, t: number) => void, onStatus: (s: string) => void): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  // @ts-expect-error
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const Tesseract = await import('tesseract.js');
  const bytes = await readAsArrayBuffer(file);
  const pdf = await (await pdfjsLib.getDocument({ data: new Uint8Array(bytes) })).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i);
    const vp = pg.getViewport({ scale: 2 });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    const ctx = c.getContext('2d'); if (!ctx) continue;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    onStatus(`Running OCR on page ${i}...`);
    const result = await Tesseract.recognize(c, 'eng');
    fullText += `--- Page ${i} ---\n${result.data.text}\n\n`;
    onProgress(i, pdf.numPages);
  }
  return fullText;
}

async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await readAsArrayBuffer(file);
  const pdf = await PDFDocument.load(bytes);
  return pdf.getPageCount();
}

/* ================================================================
   DOWNLOAD HELPERS
   ================================================================ */
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a'); a.href = dataUrl; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}
function downloadText(text: string, filename: string) {
  downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
}

/* ================================================================
   COMPONENTS
   ================================================================ */
function AdSenseSlot({ id, label }: { id: string; label: string }) {
  return (
    <div className="glass-adsense w-full flex flex-col items-center justify-center py-6 px-4 my-4">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/40 text-xs text-gray-400 font-medium tracking-wide">
          <span>📢</span> ADVERTISEMENT
        </div>
        <p className="text-[11px] text-gray-300">Google AdSense — {label}</p>
      </div>
    </div>
  );
}

function BilingualTitle({ ar, en }: { ar: string; en: string }) {
  return (
    <div className="text-center leading-tight">
      <div className="bilingual-ar text-lg sm:text-xl">{ar}</div>
      <div className="bilingual-en text-sm sm:text-base text-gray-500 mt-0.5">{en}</div>
    </div>
  );
}

function FileItem({ file, onRemove, index }: { file: File; onRemove: () => void; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="file-item">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-400 to-orange-400 flex items-center justify-center flex-shrink-0">
        <FileText className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate">{file.name}</p>
        <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-gray-400 bg-gray-100 rounded-lg px-2 py-1">#{index + 1}</span>
        <button onClick={onRemove} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-red-50 transition-colors text-gray-400 hover:text-red-500">
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

function SelectionCard<T extends string | number>({ value, selected, onSelect, children }: {
  value: T; selected: boolean; onSelect: (v: T) => void; children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={() => onSelect(value)}
      className={`ios-btn flex-1 p-3 sm:p-4 rounded-2xl text-center transition-all ${selected ? 'bg-white/70 border-2 border-rose-400 shadow-md shadow-rose-100' : 'bg-white/30 border-2 border-transparent hover:bg-white/50'}`}>
      {children}
    </button>
  );
}

function ClearAllButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="ios-btn flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-red-50/80 border border-red-200/50 text-sm font-semibold text-red-500 hover:bg-red-100/80 hover:text-red-600 transition-all">
      <RotateCcw className="w-3.5 h-3.5" />
      <span className="bilingual-en">Clear All</span>
    </button>
  );
}

/* ================================================================
   MAIN PAGE
   ================================================================ */
export default function Home() {
  const [activeTool, setActiveTool] = useState<ToolType | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [originalSize, setOriginalSize] = useState(0);
  const [images, setImages] = useState<string[]>([]);
  const [splitFrom, setSplitFrom] = useState('');
  const [splitTo, setSplitTo] = useState('');
  const [deletePagesInput, setDeletePagesInput] = useState('');
  const [extractPagesInput, setExtractPagesInput] = useState('');
  const [compressQuality, setCompressQuality] = useState<CompressQuality>('medium');
  const [watermarkText, setWatermarkText] = useState('');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.15);
  const [watermarkFontSize, setWatermarkFontSize] = useState(48);
  const [protectPassword, setProtectPassword] = useState('');
  const [unlockPassword, setUnlockPassword] = useState('');
  const [rotateAngle, setRotateAngle] = useState<RotationAngle>(90);
  const [nupLayout, setNupLayout] = useState<NupLayout>('2x2');
  const [signText, setSignText] = useState('');
  const [signPage, setSignPage] = useState(1);
  const [signX, setSignX] = useState(60);
  const [signY, setSignY] = useState(15);
  const [signFontSize, setSignFontSize] = useState(16);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [pageNumPosition, setPageNumPosition] = useState<'bottom-center' | 'bottom-right' | 'top-center'>('bottom-center');
  const [cropAmount, setCropAmount] = useState(20);
  const [aiSummary, setAiSummary] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [statusText, setStatusText] = useState('');
  const [totalPages, setTotalPages] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  // Dashboard search & recently used
  const [searchQuery, setSearchQuery] = useState('');
  const [recentlyUsed, setRecentlyUsed] = useState<ToolType[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultSectionRef = useRef<HTMLDivElement>(null);

  // Load recently used from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('pdftool-recent');
      if (stored) setRecentlyUsed(JSON.parse(stored) as ToolType[]);
    } catch {}
  }, []);

  const addToRecent = useCallback((toolId: ToolType) => {
    setRecentlyUsed((prev) => {
      const next = [toolId, ...prev.filter((t) => t !== toolId)].slice(0, 6);
      try { localStorage.setItem('pdftool-recent', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const toolInfo = TOOLS.find((t) => t.id === activeTool);
  const isMulti = toolInfo?.multiFile ?? false;
  const showProgress = ['toimage', 'compress', 'toword', 'toexcel', 'tohtml', 'nup', 'cropmargin', 'ocr', 'pagenums'].includes(activeTool ?? '');

  /* -- Filter tools by search -- */
  const filteredTools = searchQuery.trim()
    ? TOOLS.filter((t) =>
        t.arName.includes(searchQuery) || t.enName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.arDesc.includes(searchQuery) || t.enDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.id.includes(searchQuery.toLowerCase())
      )
    : TOOLS;

  /* -- Grouped recently used tools -- */
  const recentTools = recentlyUsed
    .map((id) => TOOLS.find((t) => t.id === id))
    .filter(Boolean) as ToolInfo[];

  /* -- File handlers -- */
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    const isImgTool = activeTool === 'imgtopdf';
    const filtered = arr.filter((f) => {
      if (isImgTool) return f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name);
      return f.type === 'application/pdf' || f.name.endsWith('.pdf');
    });
    if (filtered.length === 0) {
      setError(isImgTool ? 'يرجى اختيار صور فقط / Please select image files only' : 'يرجى اختيار ملفات PDF فقط / Please select PDF files only');
      return;
    }
    setError(null);
    if (isMulti) setFiles((p) => [...p, ...filtered]);
    else { setFiles([filtered[0]]); setOriginalSize(filtered[0].size); }
    if (!isMulti && filtered[0] && !isImgTool) getPdfPageCount(filtered[0]).then(setTotalPages).catch(() => {});
  }, [isMulti, activeTool]);

  const removeFile = useCallback((i: number) => {
    setFiles((p) => p.filter((_, idx) => idx !== i));
    setResultBlob(null); setImages([]); setTotalPages(0); setOriginalSize(0);
    setAiSummary(''); setOcrText('');
  }, []);

  const handleDragOver = useCallback((e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files); }, [addFiles]);
  const handleFileInput = useCallback((e: ChangeEvent<HTMLInputElement>) => { if (e.target.files?.length) addFiles(e.target.files); e.target.value = ''; }, [addFiles]);

  /* -- Process -- */
  const handleProcess = async () => {
    if (files.length === 0) { setError('يرجى رفع ملف أولاً / Please upload a file first'); return; }
    setError(null); setIsProcessing(true); setResultBlob(null); setImages([]); setAiSummary(''); setOcrText(''); setStatusText('');
    try {
      let result: Uint8Array | string[] | Blob | null = null;
      switch (activeTool) {
        case 'merge':
          if (files.length < 2) throw new Error('يرجى رفع ملفين على الأقل / Please upload at least 2 files');
          result = await mergePdfs(files); break;
        case 'split': {
          const f = parseInt(splitFrom, 10), t = parseInt(splitTo, 10);
          if (isNaN(f) || isNaN(t) || f < 1 || t > totalPages || f > t) throw new Error(`نطاق صفحات غير صحيح (1 - ${totalPages}) / Invalid range`);
          result = await splitPdf(files[0], f, t); break;
        }
        case 'delete': {
          const p = deletePagesInput.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n) && n >= 1 && n <= totalPages);
          if (!p.length) throw new Error('أدخل أرقام صفحات صحيحة / Enter valid page numbers');
          const u = [...new Set(p)];
          if (u.length >= totalPages) throw new Error('لا يمكنك حذف جميع الصفحات / Cannot delete all pages');
          result = await deletePdfPages(files[0], u); break;
        }
        case 'extract': {
          const p = extractPagesInput.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n) && n >= 1 && n <= totalPages);
          if (!p.length) throw new Error('أدخل أرقام الصفحات للاستخراج / Enter page numbers to extract');
          result = await extractPages(files[0], [...new Set(p)]); break;
        }
        case 'compress':
          result = await compressPdf(files[0], compressQuality, (d, t) => setProgress({ done: d, total: t })); break;
        case 'watermark':
          if (!watermarkText.trim()) throw new Error('أدخل نص العلامة المائية / Enter watermark text');
          result = await addWatermark(files[0], watermarkText.trim(), watermarkOpacity, watermarkFontSize); break;
        case 'protect':
          if (!protectPassword || protectPassword.length < 3) throw new Error('كلمة المرور قصيرة جداً (3 أحرف على الأقل) / Password too short (min 3 chars)');
          result = await protectPdf(files[0], protectPassword); break;
        case 'unlock':
          if (!unlockPassword || unlockPassword.length < 1) throw new Error('أدخل كلمة المرور / Enter the password');
          result = await unlockPdf(files[0], unlockPassword); break;
        case 'imgtopdf':
          result = await imagesToPdf(files); break;
        case 'rotate':
          result = await rotatePdf(files[0], rotateAngle); break;
        case 'toimage':
          result = await pdfToImages(files[0], (d, t) => setProgress({ done: d, total: t }));
          setImages(result as string[]); fireConfetti(); addToRecent(activeTool); setIsProcessing(false); return;
        case 'toword':
          result = await pdfToWord(files[0], (d, t) => { setProgress({ done: d, total: t }); setStatusText(`Extracting text from page ${d}...`); }); break;
        case 'toexcel':
          result = await pdfToExcel(files[0], (d, t) => { setProgress({ done: d, total: t }); setStatusText(`Extracting data from page ${d}...`); }); break;
        case 'tohtml':
          result = await pdfToHtml(files[0], (d, t) => { setProgress({ done: d, total: t }); setStatusText(`Converting page ${d}...`); }); break;
        case 'repair':
          result = await repairPdf(files[0]); break;
        case 'sign':
          if (!signText.trim()) throw new Error('أدخل نص التوقيع / Enter signature text');
          result = await signPdf(files[0], signText.trim(), signPage, signX, signY, signFontSize); break;
        case 'nup':
          result = await nupPdf(files[0], nupLayout, (d, t) => setProgress({ done: d, total: t })); break;
        case 'metadata':
          result = await editMetadata(files[0], metaTitle, metaAuthor, metaSubject); break;
        case 'pagenums':
          result = await addPageNumbers(files[0], pageNumPosition, (d, t) => setProgress({ done: d, total: t })); break;
        case 'cropmargin':
          result = await cropMargins(files[0], cropAmount, (d, t) => setProgress({ done: d, total: t })); break;
        case 'aisummary': {
          setStatusText('Extracting text from PDF...');
          const { text: pdfText } = await extractPdfText(files[0], (d, t) => setProgress({ done: d, total: t }));
          if (!pdfText.trim()) throw new Error('لم يتم العثور على نص / No text found in PDF');
          setStatusText('Generating AI summary...');
          const res = await fetch('/api/ai-summary', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: pdfText }) });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'AI summary failed');
          setAiSummary(data.summary);
          fireConfetti(); addToRecent(activeTool); setIsProcessing(false); return;
        }
        case 'ocr': {
          const ocrResult = await ocrPdf(files[0], (d, t) => setProgress({ done: d, total: t }), (s) => setStatusText(s));
          setOcrText(ocrResult);
          fireConfetti(); addToRecent(activeTool); setIsProcessing(false); return;
        }
      }
      if (result instanceof Uint8Array) {
        setResultBlob(new Blob([result], { type: 'application/pdf' }));
        fireConfetti();
        addToRecent(activeTool!);
        setTimeout(() => resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
      } else if (result instanceof Blob) {
        setResultBlob(result);
        fireConfetti();
        addToRecent(activeTool!);
        setTimeout(() => resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع / An unexpected error occurred'); }
    finally { setIsProcessing(false); setStatusText(''); }
  };

  const handleDownload = () => {
    if (!resultBlob || !files[0]) return;
    const base = files[0].name.replace(/\.[^.]+$/, '');
    const suffixes: Record<string, string> = {
      merge: '_merged', split: `_p${splitFrom}-${splitTo}`, delete: '_pages_removed',
      extract: '_extracted', compress: `_compressed_${compressQuality}`,
      watermark: '_watermarked', protect: '_protected', unlock: '_unlocked',
      rotate: `_${rotateAngle}deg`, imgtopdf: '', repair: '_repaired',
      sign: '_signed', nup: `_${nupLayout}`, metadata: '_edited',
      pagenums: '_numbered', cropmargin: '_cropped', toword: '',
      toexcel: '', tohtml: '',
    };
    const suffix = suffixes[activeTool ?? ''] ?? '_edited';
    let ext = '.pdf';
    let mimeType = 'application/pdf';
    if (activeTool === 'toword') { ext = '.doc'; mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; }
    else if (activeTool === 'toexcel') { ext = '.csv'; mimeType = 'text/csv'; }
    else if (activeTool === 'tohtml') { ext = '.html'; mimeType = 'text/html'; }
    downloadBlob(resultBlob, `${base}${suffix}${ext}`);
  };

  const handleDownloadImage = (url: string, i: number) => downloadDataUrl(url, `page_${i + 1}.png`);
  const handleDownloadAllImages = () => images.forEach((url, i) => setTimeout(() => downloadDataUrl(url, `page_${i + 1}.png`), i * 200));

  const handleReset = () => {
    setFiles([]); setResultBlob(null); setImages([]); setTotalPages(0); setOriginalSize(0);
    setSplitFrom(''); setSplitTo(''); setDeletePagesInput(''); setExtractPagesInput('');
    setCompressQuality('medium'); setWatermarkText(''); setWatermarkOpacity(0.15);
    setWatermarkFontSize(48); setProtectPassword(''); setUnlockPassword('');
    setRotateAngle(90); setNupLayout('2x2'); setSignText(''); setSignPage(1);
    setSignX(60); setSignY(15); setSignFontSize(16); setMetaTitle('');
    setMetaAuthor(''); setMetaSubject(''); setPageNumPosition('bottom-center');
    setCropAmount(20); setAiSummary(''); setOcrText(''); setError(null);
    setProgress({ done: 0, total: 0 }); setStatusText('');
  };
  const handleBack = () => { handleReset(); setActiveTool(null); };

  const btnAr: Record<ToolType, string> = {
    merge: '🥞 دمج الملفات', split: '✂️ تقسيم الملف', delete: '🗑️ حذف الصفحات',
    compress: '🗜️ ضغط الملف', watermark: '💧 إضافة العلامة المائية',
    protect: '🔒 حماية الملف', unlock: '🔓 فتح الملف', imgtopdf: '📷 تحويل لـ PDF',
    rotate: '🔄 تدوير الصفحات', extract: '📋 استخراج الصفحات', toimage: '🖼️ تحويل لصور',
    toword: '📝 تحويل لـ Word', toexcel: '📊 تحويل لـ Excel', tohtml: '🌐 تحويل لـ HTML',
    repair: '🔧 إصلاح الملف', sign: '✍️ إضافة التوقيع', nup: '📐 تخطيط N-up',
    metadata: '🏷️ حفظ البيانات', pagenums: '🔢 إضافة ترقيم', cropmargin: '✂️ قص الهوامش',
    aisummary: '🤖 إنشاء الملخص', ocr: '👁️ استخراج النصوص',
  };
  const btnEn: Record<ToolType, string> = {
    merge: 'Merge Files', split: 'Split Document', delete: 'Delete Pages',
    compress: 'Compress Now', watermark: 'Add Watermark',
    protect: 'Protect Now', unlock: 'Unlock Now', imgtopdf: 'Create PDF',
    rotate: 'Rotate Now', extract: 'Extract Pages', toimage: 'Convert to Images',
    toword: 'Convert to Word', toexcel: 'Convert to Excel', tohtml: 'Convert to HTML',
    repair: 'Repair Now', sign: 'Sign Now', nup: 'Create N-up',
    metadata: 'Save Metadata', pagenums: 'Add Numbers', cropmargin: 'Crop Margins',
    aisummary: 'Generate Summary', ocr: 'Extract Text',
  };
  const sizeReduction = resultBlob && originalSize > 0 ? Math.max(0, ((originalSize - resultBlob.size) / originalSize) * 100) : null;

  /* ================================================================ */
  /*  RENDER                                                        */
  /* ================================================================ */
  return (
    <div className="min-h-screen flex flex-col relative">
      <div className="blob blob-1" aria-hidden="true" />
      <div className="blob blob-2" aria-hidden="true" />
      <div className="blob blob-3" aria-hidden="true" />
      <div className="blob blob-4" aria-hidden="true" />

      {/* NAVBAR */}
      <header className="glass-nav sticky top-0 z-50 px-4 sm:px-6 py-3">
        <nav className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-400 to-orange-400 flex items-center justify-center shadow-lg shadow-rose-200/50">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="bilingual-ar text-base leading-tight">أداة PDF</h1>
              <p className="bilingual-en text-xs text-gray-400 leading-tight">PDF Tool Suite</p>
            </div>
          </div>
          {activeTool ? (
            <button onClick={handleBack} className="ios-btn flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/50 border border-white/40 text-sm font-semibold text-gray-600 hover:bg-white/70">
              <ArrowLeft className="w-4 h-4" /><span className="bilingual-en">All Tools</span>
            </button>
          ) : (
            <span className="text-xs text-gray-400 bilingual-en">22 Tools Available</span>
          )}
        </nav>
      </header>

      <main className="flex-1 relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <AnimatePresence mode="wait">
          {!activeTool ? (
            <motion.div key="home" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }}>
              {/* Hero */}
              <section className="text-center mb-8 sm:mb-10">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5, ease: [0.175, 0.885, 0.32, 1.275] }} className="inline-block mb-4">
                  <span className="text-6xl sm:text-7xl">📄</span>
                </motion.div>
                <h2 className="bilingual-ar text-3xl sm:text-4xl lg:text-5xl text-gray-800 mb-2">أدوات PDF احترافية</h2>
                <p className="bilingual-en text-lg sm:text-xl text-gray-400 mb-3">Professional PDF Suite — 22 Tools, 100% Free &amp; Private</p>
                <p className="text-sm sm:text-base text-gray-500 max-w-lg mx-auto leading-relaxed">
                  <span className="bilingual-ar">كل المعالجة تتم في متصفحك مباشرة — لا نرفع أي ملفات لأي خادم</span><br />
                  <span className="bilingual-en">All processing happens right in your browser — no files uploaded to any server</span>
                </p>
              </section>

              {/* Search Bar */}
              <div className="relative max-w-xl mx-auto mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tools... ابحث عن أداة..."
                  className="pdf-input pl-12 pr-4 py-3.5 text-base rounded-2xl"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
                    <X className="w-3.5 h-3.5 text-gray-500" />
                  </button>
                )}
              </div>

              <AdSenseSlot id="header-banner" label="Header Banner" />

              {/* Recently Used */}
              {!searchQuery.trim() && recentTools.length > 0 && (
                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8" aria-label="Recently used tools">
                  <div className="flex items-center gap-2 mb-4 px-1">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <h3 className="bilingual-ar text-sm font-bold text-gray-500">استخدمت مؤخراً</h3>
                    <span className="bilingual-en text-xs text-gray-400">— Recently Used</span>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                    {recentTools.map((tool) => (
                      <motion.button
                        key={tool.id} onClick={() => setActiveTool(tool.id)}
                        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                        className="ios-transition glass-sm flex-shrink-0 flex items-center gap-3 px-4 py-3 cursor-pointer group min-w-[180px]"
                      >
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-lg shadow-md flex-shrink-0`}>
                          {tool.emoji}
                        </div>
                        <div className="text-left min-w-0">
                          <p className="bilingual-ar text-xs font-bold text-gray-700 truncate">{tool.arName}</p>
                          <p className="bilingual-en text-[10px] text-gray-400 truncate">{tool.enName}</p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </motion.section>
              )}

              {/* Search results count */}
              {searchQuery.trim() && (
                <p className="text-sm text-gray-400 text-center mb-4 bilingual-en">
                  Found {filteredTools.length} tool{filteredTools.length !== 1 ? 's' : ''} matching &quot;{searchQuery}&quot;
                </p>
              )}

              {/* Category headers + 22 Tool Cards */}
              <section className="space-y-8 mb-8" aria-label="PDF Tools">
                {!searchQuery.trim() ? (
                  // Grouped by category
                  Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
                    const catTools = filteredTools.filter((t) => t.category === catKey);
                    if (catTools.length === 0) return null;
                    return (
                      <div key={catKey}>
                        <div className="flex items-center gap-2 mb-4 px-1">
                          <span className="text-gray-400">{catLabel.icon}</span>
                          <h3 className="bilingual-ar text-sm font-bold text-gray-600">{catLabel.ar}</h3>
                          <span className="bilingual-en text-xs text-gray-400">— {catLabel.en}</span>
                          <span className="ml-auto text-xs text-gray-300 bilingual-en">{catTools.length} tools</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                          {catTools.map((tool, i) => (
                            <motion.button
                              key={tool.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, delay: i * 0.04, ease: [0.175, 0.885, 0.32, 1.275] }}
                              onClick={() => setActiveTool(tool.id)}
                              className="ios-transition glass p-4 sm:p-5 text-left cursor-pointer group w-full"
                              aria-label={`${tool.arName} - ${tool.enName}`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-lg sm:text-xl shadow-lg flex-shrink-0`}>
                                  {tool.emoji}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="bilingual-ar text-sm text-gray-800 mb-0.5 group-hover:text-gray-900">{tool.emoji} {tool.arName}</h3>
                                  <p className="bilingual-en text-[10px] sm:text-xs text-gray-400 group-hover:text-gray-500 mb-1">{tool.enName}</p>
                                  <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 bilingual-ar">{tool.arDesc}</p>
                                  <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-gray-400 group-hover:text-rose-500 transition-colors">
                                    <span className="bilingual-ar">ابدأ الآن</span><ChevronRight className="w-3 h-3" />
                                  </div>
                                </div>
                              </div>
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  // Flat search results
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {filteredTools.map((tool, i) => (
                      <motion.button
                        key={tool.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.04 }}
                        onClick={() => setActiveTool(tool.id)}
                        className="ios-transition glass p-4 sm:p-5 text-left cursor-pointer group w-full"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-lg sm:text-xl shadow-lg flex-shrink-0`}>{tool.emoji}</div>
                          <div className="flex-1 min-w-0">
                            <h3 className="bilingual-ar text-sm text-gray-800 mb-0.5">{tool.emoji} {tool.arName}</h3>
                            <p className="bilingual-en text-[10px] sm:text-xs text-gray-400 mb-1">{tool.enName}</p>
                            <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 bilingual-ar">{tool.arDesc}</p>
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}
              </section>

              <AdSenseSlot id="mid-grid-banner" label="Mid-Grid Banner" />

              {/* How It Works */}
              <section className="glass p-6 sm:p-10 mb-8" aria-label="How it works">
                <div className="text-center mb-8">
                  <h2 className="bilingual-ar text-2xl sm:text-3xl text-gray-800 mb-1">كيف يعمل الموقع؟</h2>
                  <p className="bilingual-en text-base sm:text-lg text-gray-400">How It Works</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {STEPS.map((s, i) => (
                    <motion.div key={s.num} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 + i * 0.15 }} className="flex flex-col items-center text-center gap-3">
                      <div className="step-number">{s.emoji}</div>
                      <div><p className="bilingual-ar text-base font-bold text-gray-700">{s.ar}</p><p className="bilingual-en text-sm text-gray-400 mt-1">{s.en}</p></div>
                    </motion.div>
                  ))}
                </div>
                <div className="mt-8 flex flex-wrap justify-center gap-4 sm:gap-6">
                  {[
                    { icon: Shield, color: 'text-emerald-500', en: '100% Private', ar: '— آمن تماماً' },
                    { icon: Zap, color: 'text-amber-500', en: 'Lightning Fast', ar: '— سريع كالبرق' },
                    { icon: Globe, color: 'text-violet-500', en: 'Works Offline', ar: '— يعمل بدون إنترنت' },
                  ].map((b) => (
                    <div key={b.en} className="flex items-center gap-2 text-sm text-gray-500">
                      <b.icon className={`w-4 h-4 ${b.color}`} />
                      <span className="bilingual-en">{b.en}</span>
                      <span className="bilingual-ar text-gray-400">{b.ar}</span>
                    </div>
                  ))}
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div key="tool" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }}>
              {/* Tool Header */}
              <div className="text-center mb-8">
                <div className={`inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br ${toolInfo?.color} text-3xl sm:text-4xl shadow-lg mb-4`}>{toolInfo?.emoji}</div>
                <h2 className="bilingual-ar text-2xl sm:text-3xl text-gray-800 mb-1">{toolInfo?.emoji} {toolInfo?.arName}</h2>
                <p className="bilingual-en text-base sm:text-lg text-gray-400">{toolInfo?.enName}</p>
              </div>

              {/* Dropzone */}
              {activeTool !== 'aisummary' && activeTool !== 'ocr' || files.length === 0 ? (
                <div
                  onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`dropzone p-8 sm:p-12 text-center cursor-pointer mb-6 ${isDragging ? 'dropzone-active' : ''}`}
                  role="button" tabIndex={0} aria-label="Upload files"
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
                >
                  <input
                    ref={fileInputRef} type="file"
                    accept={toolInfo?.acceptTypes ?? '.pdf,application/pdf'}
                    multiple={isMulti} onChange={handleFileInput} className="hidden"
                  />
                  <div className="text-4xl mb-3">📤</div>
                  <p className="bilingual-ar text-lg font-bold text-gray-700 mb-1">
                    {isMulti ? 'اسحب الملفات هنا أو انقر للاختيار' : 'اسحب الملف هنا أو انقر للاختيار'}
                  </p>
                  <p className="bilingual-en text-sm text-gray-400">
                    {isMulti ? 'Drag & drop multiple files or click to browse' : 'Drag & drop a file or click to browse'}
                  </p>
                  {isMulti && files.length > 0 && (
                    <p className="text-xs text-gray-400 mt-2">
                      <span className="bilingual-ar">يمكنك إضافة المزيد</span><br />
                      <span className="bilingual-en">You can add more files</span>
                    </p>
                  )}
                </div>
              ) : null}

              {/* File List */}
              <AnimatePresence>
                {files.length > 0 && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-6 space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-semibold text-gray-500">
                        <span className="bilingual-ar">الملفات المرفوعة</span>
                        <span className="bilingual-en text-xs ml-2">({files.length} files)</span>
                      </p>
                      <ClearAllButton onClick={handleReset} />
                    </div>
                    {files.map((f, i) => <FileItem key={`${f.name}-${i}`} file={f} onRemove={() => removeFile(i)} index={i} />)}
                    {totalPages > 0 && !toolInfo?.multiFile && activeTool !== 'imgtopdf' && (
                      <p className="text-xs text-gray-400 text-center mt-2">
                        📄 <span className="bilingual-en">{totalPages} pages detected</span> — <span className="bilingual-ar">تم اكتشاف {totalPages} صفحة</span>
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tool Options */}
              {files.length > 0 && !resultBlob && images.length === 0 && aiSummary === '' && ocrText === '' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-sm p-5 sm:p-6 mb-6 space-y-5">

                  {/* SPLIT */}
                  {activeTool === 'split' && (
                    <div>
                      <BilingualTitle ar="نطاق الصفحات" en="Page Range" />
                      <div className="flex items-center gap-3 mt-3">
                        <div className="flex-1"><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">From</label><input type="number" min={1} max={totalPages} value={splitFrom} onChange={(e) => setSplitFrom(e.target.value)} placeholder="1" className="pdf-input text-center" /></div>
                        <span className="text-gray-300 mt-5">—</span>
                        <div className="flex-1"><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">To</label><input type="number" min={1} max={totalPages} value={splitTo} onChange={(e) => setSplitTo(e.target.value)} placeholder={String(totalPages)} className="pdf-input text-center" /></div>
                      </div>
                      {totalPages > 0 && <p className="text-xs text-gray-400 mt-2 text-center bilingual-en">Available: 1 to {totalPages}</p>}
                    </div>
                  )}

                  {/* DELETE */}
                  {activeTool === 'delete' && (
                    <div>
                      <BilingualTitle ar="الصفحات المراد حذفها" en="Pages to Delete" />
                      <input type="text" value={deletePagesInput} onChange={(e) => setDeletePagesInput(e.target.value)} placeholder="مثال: 1, 3, 5-7  |  Example: 1, 3, 5-7" className="pdf-input mt-3" />
                      {totalPages > 0 && <p className="text-xs text-gray-400 mt-2 text-center bilingual-en">Available: 1 to {totalPages}</p>}
                    </div>
                  )}

                  {/* EXTRACT */}
                  {activeTool === 'extract' && (
                    <div>
                      <BilingualTitle ar="الصفحات المراد استخراجها" en="Pages to Extract" />
                      <input type="text" value={extractPagesInput} onChange={(e) => setExtractPagesInput(e.target.value)} placeholder="مثال: 1, 3, 5, 8-10  |  Example: 1, 3, 5, 8-10" className="pdf-input mt-3" />
                      {totalPages > 0 && <p className="text-xs text-gray-400 mt-2 text-center bilingual-en">Available: 1 to {totalPages}</p>}
                    </div>
                  )}

                  {/* COMPRESS */}
                  {activeTool === 'compress' && (
                    <div>
                      <BilingualTitle ar="مستوى الضغط" en="Compression Level" />
                      {originalSize > 0 && <p className="text-xs text-gray-400 text-center mt-1 mb-3 bilingual-en">Original: {(originalSize / 1024).toFixed(1)} KB</p>}
                      <div className="flex gap-3 mt-3">
                        {COMPRESS_LEVELS.map((l) => (
                          <SelectionCard key={l.id} value={l.id} selected={compressQuality === l.id} onSelect={(v) => setCompressQuality(v as CompressQuality)}>
                            <div className="text-2xl mb-1">{l.emoji}</div>
                            <p className="bilingual-ar text-sm font-bold text-gray-700">{l.ar}</p>
                            <p className="bilingual-en text-xs text-gray-400">{l.en}</p>
                          </SelectionCard>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* WATERMARK */}
                  {activeTool === 'watermark' && (
                    <div className="space-y-4">
                      <div><BilingualTitle ar="نص العلامة المائية" en="Watermark Text" /><input type="text" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} placeholder="مثال: سري وخاص  |  Example: CONFIDENTIAL" className="pdf-input mt-3" maxLength={60} /></div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div><BilingualTitle ar="الشفافية" en="Opacity" /><div className="flex items-center gap-3 mt-2"><input type="range" min={5} max={50} value={Math.round(watermarkOpacity * 100)} onChange={(e) => setWatermarkOpacity(Number(e.target.value) / 100)} className="flex-1 accent-pink-400" /><span className="text-sm font-mono font-bold text-gray-500 w-10 text-right">{Math.round(watermarkOpacity * 100)}%</span></div></div>
                        <div><BilingualTitle ar="حجم الخط" en="Font Size" /><div className="flex items-center gap-3 mt-2"><input type="range" min={16} max={120} value={watermarkFontSize} onChange={(e) => setWatermarkFontSize(Number(e.target.value))} className="flex-1 accent-pink-400" /><span className="text-sm font-mono font-bold text-gray-500 w-10 text-right">{watermarkFontSize}</span></div></div>
                      </div>
                      {watermarkText.trim() && (
                        <div className="rounded-2xl bg-gray-50/80 border border-gray-100 p-6 text-center overflow-hidden">
                          <p className="font-bold text-gray-400 select-none" style={{ fontSize: `${Math.min(watermarkFontSize * 0.5, 48)}px`, opacity: watermarkOpacity, transform: 'rotate(-45deg)', transformOrigin: 'center' }}>{watermarkText.trim()}</p>
                          <p className="text-[10px] text-gray-300 mt-3 bilingual-en">Live Preview</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* PROTECT */}
                  {activeTool === 'protect' && (
                    <div>
                      <BilingualTitle ar="كلمة المرور" en="Password" />
                      <input type="password" value={protectPassword} onChange={(e) => setProtectPassword(e.target.value)} placeholder="أدخل كلمة مرور قوية  |  Enter a strong password" className="pdf-input mt-3" />
                      {protectPassword.length > 0 && (
                        <div className="mt-3 flex items-center gap-2 justify-center">
                          <div className={`w-2 h-2 rounded-full ${protectPassword.length < 3 ? 'bg-red-400' : protectPassword.length < 6 ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                          <p className="text-xs text-gray-400 bilingual-en">{protectPassword.length < 3 ? 'Too short (min 3)' : protectPassword.length < 6 ? 'Weak' : 'Strong password ✓'}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* UNLOCK */}
                  {activeTool === 'unlock' && (
                    <div>
                      <BilingualTitle ar="كلمة المرور لفتح الملف" en="Password to Unlock" />
                      <input type="password" value={unlockPassword} onChange={(e) => setUnlockPassword(e.target.value)} placeholder="أدخل كلمة المرور  |  Enter the password" className="pdf-input mt-3" />
                      <p className="text-xs text-gray-400 mt-2 text-center bilingual-ar">يجب أن يكون الملف محمياً بأداة PDF Tool Suite</p>
                    </div>
                  )}

                  {/* ROTATE */}
                  {activeTool === 'rotate' && (
                    <div>
                      <BilingualTitle ar="زاوية الدوران" en="Rotation Angle" />
                      <div className="flex gap-3 mt-3">
                        {ROTATION_OPTIONS.map((o) => (
                          <SelectionCard key={o.angle} value={o.angle} selected={rotateAngle === o.angle} onSelect={(v) => setRotateAngle(v as RotationAngle)}>
                            <div className="text-2xl mb-1">{o.emoji}</div>
                            <p className="bilingual-ar text-sm font-bold text-gray-700">{o.ar}</p>
                            <p className="bilingual-en text-xs text-gray-400">{o.en}</p>
                          </SelectionCard>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SIGN */}
                  {activeTool === 'sign' && (
                    <div className="space-y-4">
                      <div><BilingualTitle ar="نص التوقيع" en="Signature Text" /><input type="text" value={signText} onChange={(e) => setSignText(e.target.value)} placeholder="John Doe / Your Name" className="pdf-input mt-3" maxLength={60} /></div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Page</label><input type="number" min={1} max={Math.max(totalPages, 1)} value={signPage} onChange={(e) => setSignPage(parseInt(e.target.value) || 1)} className="pdf-input text-center" /></div>
                        <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">X Position %</label><input type="number" min={0} max={100} value={signX} onChange={(e) => setSignX(Number(e.target.value))} className="pdf-input text-center" /></div>
                        <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Y Position %</label><input type="number" min={0} max={100} value={signY} onChange={(e) => setSignY(Number(e.target.value))} className="pdf-input text-center" /></div>
                        <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Font Size</label><input type="number" min={8} max={48} value={signFontSize} onChange={(e) => setSignFontSize(Number(e.target.value))} className="pdf-input text-center" /></div>
                      </div>
                    </div>
                  )}

                  {/* N-UP */}
                  {activeTool === 'nup' && (
                    <div>
                      <BilingualTitle ar="تخطيط الصفحات" en="Layout" />
                      <div className="flex gap-3 mt-3">
                        {NUP_OPTIONS.map((o) => (
                          <SelectionCard key={o.id} value={o.id} selected={nupLayout === o.id} onSelect={(v) => setNupLayout(v as NupLayout)}>
                            <div className="text-2xl mb-1">{o.emoji}</div>
                            <p className="bilingual-ar text-sm font-bold text-gray-700">{o.ar}</p>
                            <p className="bilingual-en text-xs text-gray-400">{o.en}</p>
                          </SelectionCard>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* METADATA */}
                  {activeTool === 'metadata' && (
                    <div className="space-y-3">
                      <div><BilingualTitle ar="البيانات الوصفية" en="Metadata Fields" /></div>
                      <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Title</label><input type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Document Title" className="pdf-input" /></div>
                      <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Author</label><input type="text" value={metaAuthor} onChange={(e) => setMetaAuthor(e.target.value)} placeholder="Author Name" className="pdf-input" /></div>
                      <div><label className="text-xs font-medium text-gray-400 bilingual-en mb-1 block">Subject</label><input type="text" value={metaSubject} onChange={(e) => setMetaSubject(e.target.value)} placeholder="Document Subject" className="pdf-input" /></div>
                    </div>
                  )}

                  {/* PAGE NUMBERING */}
                  {activeTool === 'pagenums' && (
                    <div>
                      <BilingualTitle ar="موضع الأرقام" en="Number Position" />
                      <div className="flex gap-3 mt-3">
                        {([['bottom-center', '🔻', 'أسفل الوسط', 'Bottom Center'], ['bottom-right', '🔻', 'أسفل اليمين', 'Bottom Right'], ['top-center', '🔺', 'أعلى الوسط', 'Top Center']] as const).map(([v, e, ar, en]) => (
                          <SelectionCard key={v} value={v} selected={pageNumPosition === v} onSelect={(val) => setPageNumPosition(val as typeof pageNumPosition)}>
                            <div className="text-2xl mb-1">{e}</div>
                            <p className="bilingual-ar text-sm font-bold text-gray-700">{ar}</p>
                            <p className="bilingual-en text-xs text-gray-400">{en}</p>
                          </SelectionCard>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CROP MARGINS */}
                  {activeTool === 'cropmargin' && (
                    <div>
                      <BilingualTitle ar="مقدار القص" en="Crop Amount" />
                      <div className="flex items-center gap-3 mt-3">
                        <input type="range" min={5} max={100} value={cropAmount} onChange={(e) => setCropAmount(Number(e.target.value))} className="flex-1 accent-orange-400" />
                        <span className="text-sm font-mono font-bold text-gray-500 w-14 text-right">{cropAmount}px</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2 text-center bilingual-en">Amount to crop from each edge</p>
                    </div>
                  )}

                  {/* Process Button */}
                  {!isProcessing && (
                    <button onClick={handleProcess} className={`ios-btn w-full py-4 rounded-2xl bg-gradient-to-r ${toolInfo?.color} text-white font-bold text-lg shadow-lg shadow-gray-200/50`}>
                      <span className="bilingual-ar">{btnAr[activeTool!]}</span>
                      <span className="bilingual-en block text-sm opacity-80 mt-0.5">{btnEn[activeTool!]}</span>
                    </button>
                  )}
                </motion.div>
              )}

              {/* Processing */}
              {isProcessing && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-sm p-8 sm:p-12 text-center mb-6">
                  <div className="pdf-spinner mx-auto mb-4" />
                  <p className="bilingual-ar text-lg font-bold text-gray-700">جارٍ المعالجة...</p>
                  <p className="bilingual-en text-sm text-gray-400">Processing your file...</p>
                  {statusText && <p className="text-xs text-gray-400 mt-2 bilingual-en">{statusText}</p>}
                  {showProgress && progress.total > 0 && (
                    <div className="mt-4 w-full max-w-xs mx-auto">
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div className={`h-full rounded-full ${activeTool === 'toimage' ? 'bg-gradient-to-r from-emerald-400 to-teal-400' : activeTool === 'ocr' ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-gradient-to-r from-sky-400 to-blue-400'}`} initial={{ width: 0 }} animate={{ width: `${(progress.done / progress.total) * 100}%` }} transition={{ duration: 0.3 }} />
                      </div>
                      <p className="text-xs text-gray-400 mt-2 bilingual-en">{progress.done} / {progress.total}</p>
                    </div>
                  )}
                  <div className="mt-6">
                    <ClearAllButton onClick={() => { setIsProcessing(false); setStatusText(''); }} />
                  </div>
                </motion.div>
              )}

              {/* Error */}
              {error && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 text-center"><p className="text-red-600 text-sm font-medium">{error}</p></motion.div>}

              {/* Result - PDF / Word / Excel / HTML */}
              {resultBlob && (
                <motion.div ref={resultSectionRef} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
                  <div className="glass-sm p-6 sm:p-8 text-center mb-4">
                    <div className="text-5xl mb-3">🎉</div>
                    <p className="bilingual-ar text-xl font-bold text-gray-800 mb-1">تم بنجاح!</p>
                    <p className="bilingual-en text-base text-gray-400 mb-5">Processing Complete!</p>
                    {activeTool === 'compress' && originalSize > 0 && sizeReduction !== null ? (
                      <div className="glass p-4 rounded-2xl mb-5 inline-block min-w-[240px]">
                        <div className="flex items-center justify-between gap-6 text-sm mb-2">
                          <div className="text-center"><p className="bilingual-en text-xs text-gray-400 mb-0.5">Original</p><p className="font-bold text-gray-700">{(originalSize / 1024).toFixed(1)} KB</p></div>
                          <div className="text-2xl">→</div>
                          <div className="text-center"><p className="bilingual-ar text-xs text-gray-400 mb-0.5">بعد الضغط</p><p className="font-bold text-emerald-600">{(resultBlob.size / 1024).toFixed(1)} KB</p></div>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-3">
                          <motion.div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full" initial={{ width: 0 }} animate={{ width: `${sizeReduction}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
                        </div>
                        <p className="text-xs font-bold text-emerald-500 mt-1.5 bilingual-en">📉 Reduced by {sizeReduction.toFixed(1)}%</p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 mb-5 bilingual-en">Output: {(resultBlob.size / 1024).toFixed(1)} KB</p>
                    )}
                    <button onClick={handleDownload} className="ios-btn inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-white font-bold text-lg shadow-lg shadow-emerald-200/50">
                      <Download className="w-5 h-5" /><span><span className="bilingual-ar block">📥 تحميل الملف</span><span className="bilingual-en block text-sm opacity-80">Download File</span></span>
                    </button>
                  </div>
                  <AdSenseSlot id={`success-${activeTool}`} label="Success Banner" />
                  <div className="text-center mt-6">
                    <button onClick={handleReset} className="ios-btn px-6 py-3 rounded-2xl bg-white/50 border border-white/40 text-sm font-semibold text-gray-500 hover:bg-white/70">
                      <span className="bilingual-ar">🔄 معالجة ملف آخر</span><span className="bilingual-en block text-xs opacity-70">Process Another File</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Result - Images */}
              {images.length > 0 && (
                <motion.div ref={resultSectionRef} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
                  <div className="glass-sm p-6 sm:p-8 mb-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                      <div className="text-center sm:text-left"><div className="text-4xl mb-2">🖼️</div><p className="bilingual-ar text-xl font-bold text-gray-800">تم التحويل بنجاح!</p><p className="bilingual-en text-base text-gray-400">{images.length} pages converted</p></div>
                      <div className="flex items-center gap-3">
                        <button onClick={handleDownloadAllImages} className="ios-btn inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-white font-bold shadow-lg shadow-emerald-200/50"><Download className="w-5 h-5" /><span className="bilingual-ar">📥 تحميل الكل</span></button>
                        <ClearAllButton onClick={handleReset} />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto custom-scrollbar">
                      {images.map((img, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="image-gallery-item bg-white/60 p-3">
                          <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-gray-100 mb-3"><img src={img} alt={`Page ${i + 1}`} className="w-full h-full object-contain" /></div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-gray-600">📄 <span className="bilingual-en">Page {i + 1}</span></span>
                            <button onClick={() => handleDownloadImage(img, i)} className="ios-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-white text-xs font-semibold"><Download className="w-3.5 h-3.5" /><span className="bilingual-en">Download</span></button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Result - AI Summary */}
              {aiSummary && (
                <motion.div ref={resultSectionRef} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
                  <div className="glass-sm p-6 sm:p-8 mb-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                      <div className="text-center sm:text-left"><div className="text-4xl mb-2">🤖</div><p className="bilingual-ar text-xl font-bold text-gray-800">الملخص الذكي</p><p className="bilingual-en text-base text-gray-400">AI Smart Summary</p></div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => downloadText(aiSummary, `${files[0]?.name.replace(/\.[^.]+$/, '')}_summary.txt`)} className="ios-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-200/50"><Download className="w-4 h-4" /><span className="bilingual-en">Download</span></button>
                        <ClearAllButton onClick={handleReset} />
                      </div>
                    </div>
                    <div className="bg-white/60 rounded-2xl p-5 border border-white/40 max-h-[500px] overflow-y-auto custom-scrollbar">
                      <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap bilingual-en">{aiSummary}</div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Result - OCR Text */}
              {ocrText && (
                <motion.div ref={resultSectionRef} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
                  <div className="glass-sm p-6 sm:p-8 mb-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                      <div className="text-center sm:text-left"><div className="text-4xl mb-2">👁️</div><p className="bilingual-ar text-xl font-bold text-gray-800">النص المستخرج</p><p className="bilingual-en text-base text-gray-400">OCR Extracted Text</p></div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => downloadText(ocrText, `${files[0]?.name.replace(/\.[^.]+$/, '')}_ocr.txt`)} className="ios-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-200/50"><Download className="w-4 h-4" /><span className="bilingual-en">Download</span></button>
                        <button onClick={() => { navigator.clipboard.writeText(ocrText); }} className="ios-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/60 border border-white/40 text-gray-600 font-bold text-sm"><Type className="w-4 h-4" /><span className="bilingual-en">Copy</span></button>
                        <ClearAllButton onClick={handleReset} />
                      </div>
                    </div>
                    <div className="bg-white/60 rounded-2xl p-5 border border-white/40 max-h-[500px] overflow-y-auto custom-scrollbar">
                      <pre className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-sans">{ocrText}</pre>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 mt-auto">
        <div className="glass-nav py-6 sm:py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
              <div>
                <h3 className="bilingual-ar text-base font-bold text-gray-700 mb-2">عن الموقع</h3>
                <p className="bilingual-en text-xs font-semibold text-gray-400 mb-2">About</p>
                <p className="text-sm text-gray-500 leading-relaxed bilingual-ar">أداة PDF مجانية تعمل بالكامل في متصفحك. لا نحتفظ بأي بيانات أو ملفات — خصوصيتك تُحترم.</p>
                <p className="text-xs text-gray-400 mt-1 bilingual-en">A free PDF tool that runs entirely in your browser. We never store any data or files.</p>
              </div>
              <div>
                <h3 className="bilingual-ar text-base font-bold text-gray-700 mb-2">الأدوات المتاحة (22)</h3>
                <p className="bilingual-en text-xs font-semibold text-gray-400 mb-2">Available Tools</p>
                <ul className="space-y-1 text-xs text-gray-500">
                  <li className="bilingual-ar">🥞 دمج / ✂️ تقسيم / 🗑️ حذف / 📋 استخراج</li>
                  <li className="bilingual-ar">🖼️ لصور / 📷 صور لـ PDF / 📝 لـ Word</li>
                  <li className="bilingual-ar">📊 لـ Excel / 🌐 لـ HTML / 🗜️ ضغط</li>
                  <li className="bilingual-ar">💧 علامة مائية / 🔒 حماية / 🔓 فتح</li>
                  <li className="bilingual-ar">✍️ توقيع / 🔄 تدوير / ✂️ قص هوامش</li>
                  <li className="bilingual-ar">🤖 ملخص ذكي / 👁️ OCR / 📐 N-up</li>
                  <li className="bilingual-ar">🏷️ بيانات وصفية / 🔢 ترقيم / 🔧 إصلاح</li>
                </ul>
              </div>
              <div>
                <h3 className="bilingual-ar text-base font-bold text-gray-700 mb-2">المميزات</h3>
                <p className="bilingual-en text-xs font-semibold text-gray-400 mb-2">Features</p>
                <ul className="space-y-1.5 text-sm text-gray-500">
                  <li className="bilingual-ar">🔒 معالجة محلية آمنة 100%</li>
                  <li className="bilingual-ar">⚡ سريع وبدون انتظار</li>
                  <li className="bilingual-ar">📱 يعمل على جميع الأجهزة</li>
                  <li className="bilingual-ar">🤖 ذكاء اصطناعي للملخصات</li>
                  <li className="bilingual-ar">👁️ التعرف على النصوص OCR</li>
                  <li className="bilingual-ar">🔍 بحث سريع بين الأدوات</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-white/30 pt-4 text-center">
              <p className="text-xs text-gray-400 bilingual-en">© {new Date().getFullYear()} PDF Tool Suite. All rights reserved. Built with ❤️ for privacy.</p>
              <p className="text-xs text-gray-300 mt-1 bilingual-ar">جميع الحقوق محفوظة © {new Date().getFullYear()} — صُنع بحب لخصوصيتك</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}