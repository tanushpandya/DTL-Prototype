/**
 * ToiletSure — Functional QR Code Generator & Printable Facility Placard
 * Uses maintained `qrcode` package so every QR encodes the real facility URL.
 */

import QRCode from 'qrcode';
import { Utils } from '../services/sampleData.js';

export function buildFacilityQRUrl(facilityId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#details/${encodeURIComponent(facilityId)}?source=qr`;
}

export async function generateFacilityQRDataUrl(facilityId, width = 220) {
  const targetUrl = buildFacilityQRUrl(facilityId);
  return QRCode.toDataURL(targetUrl, {
    width,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#193D35',
      light: '#FFFFFF'
    }
  });
}

export async function downloadFacilityQR(facility) {
  const dataUrl = await generateFacilityQRDataUrl(facility.id, 512);
  const slug = (facility.name || 'facility')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 42);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `toiletsure-${slug}-qr.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function openPrintablePlacard(facility, t) {
  const esc = Utils.escapeHTML;
  const dataUrl = await generateFacilityQRDataUrl(facility.id, 360);
  const qrUrl = buildFacilityQRUrl(facility.id);

  const printWin = window.open('', '_blank', 'width=680,height=820');
  if (!printWin) {
    throw new Error('Pop-up blocked. Please allow pop-ups to print the facility placard.');
  }

  printWin.document.open();
  printWin.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>ToiletSure Placard — ${esc(facility.name)}</title>
  <style>
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
      margin: 0;
      padding: 28px;
      background: #FFFFFF;
      color: #193D35;
      display: flex;
      justify-content: center;
    }
    .placard {
      width: 100%;
      max-width: 520px;
      border: 3px solid #193D35;
      border-radius: 12px;
      padding: 28px;
      text-align: center;
    }
    .brand {
      display: inline-block;
      background: #193D35;
      color: #FFFFFF;
      font-weight: 700;
      font-size: 16px;
      padding: 6px 16px;
      border-radius: 6px;
      margin-bottom: 14px;
    }
    h1 {
      font-size: 24px;
      margin: 0 0 6px;
      color: #193D35;
    }
    .meta {
      font-size: 14px;
      color: #5B655E;
      margin-bottom: 18px;
    }
    .qr-wrap {
      display: inline-block;
      border: 2px solid #C7D8CC;
      padding: 14px;
      border-radius: 10px;
      background: #FFFFFF;
      margin-bottom: 16px;
    }
    .qr-wrap img {
      display: block;
      width: 240px;
      height: 240px;
    }
    .prompt {
      font-size: 16px;
      font-weight: 700;
      margin: 0 0 8px;
    }
    .sub {
      font-size: 13px;
      color: #5B655E;
      margin: 0 0 14px;
    }
    .url-box {
      font-family: monospace;
      font-size: 11px;
      background: #F0F5F1;
      padding: 8px 10px;
      border-radius: 6px;
      word-break: break-all;
      color: #252C28;
    }
    .print-actions {
      margin-top: 18px;
    }
    .print-btn {
      background: #193D35;
      color: #FFFFFF;
      border: none;
      border-radius: 6px;
      padding: 10px 20px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      body { padding: 0; }
      .print-actions { display: none; }
    }
  </style>
</head>
<body>
  <div class="placard">
    <div class="brand">ToiletSure</div>
    <h1>${esc(facility.name)}</h1>
    <div class="meta">${esc(facility.area)} &bull; ${esc(facility.category)}</div>
    <div class="qr-wrap">
      <img src="${dataUrl}" alt="QR Code for ${esc(facility.name)}">
    </div>
    <p class="prompt">${esc(t ? t('qr.placardPrompt') : 'Scan to confirm toilet status, leave a rating, or report an issue')}</p>
    <p class="sub">${esc(facility.opening_hours)} &bull; ${esc(facility.access_conditions)}</p>
    <div class="url-box">${esc(qrUrl)}</div>
    <div class="print-actions">
      <button class="print-btn" onclick="window.print()">Print Placard</button>
    </div>
  </div>
</body>
</html>`);
  printWin.document.close();
}
