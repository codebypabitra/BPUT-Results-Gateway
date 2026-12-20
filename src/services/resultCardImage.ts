import { BputMarksData, BputStudentDetails, classifyBacklogGrade } from '../types/bput';

export interface ResultCardOptions {
  student?: BputStudentDetails | null;
  marksData: BputMarksData;
  examSession?: string;
  semesterName?: string;
  sgpaOverride?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = String(text || '').trim();
  if (!clean) return '-';
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let result = clean;
  while (result.length > 3 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

function getDivisionLabel(sgpa: number, backlogsCount: number): string {
  if (backlogsCount > 0) return `${backlogsCount} Backlog${backlogsCount > 1 ? 's' : ''} Pending`;
  if (sgpa >= 8.5) return 'First Class Distinction';
  if (sgpa >= 7.0) return 'First Class Equivalent';
  if (sgpa >= 6.0) return 'Second Class Equivalent';
  if (sgpa >= 5.0) return 'Pass Class Equivalent';
  return 'Provisional Record';
}

function loadLogoImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = setTimeout(() => resolve(null), 1200);
    img.onload = () => {
      clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };
    img.src = '/bput_logo.png';
  });
}

export async function renderResultCardCanvas(
  options: ResultCardOptions
): Promise<HTMLCanvasElement> {
  const { student, marksData, examSession, semesterName, sgpaOverride } = options;

  const grades = marksData?.grades || [];
  const rawSgpa = parseFloat(String(marksData?.sgpadetails?.sgpa || 0)) || 0;
  const sgpa = typeof sgpaOverride === 'number' ? sgpaOverride : rawSgpa;
  const totalCredits =
    parseFloat(
      String(marksData?.sgpadetails?.cretits || marksData?.sgpadetails?.credits || 0)
    ) || 0;

  const backlogCount = grades.filter(
    (g) => classifyBacklogGrade(g.grade, g.subjectTP).isBacklog
  ).length;
  const passedCount = grades.length - backlogCount;
  const hasRecheck = grades.some((g) => g.recheck === 1);
  const eqvPercentage = Math.max(0, (sgpa - 0.5) * 10).toFixed(1);
  const isAllClear = backlogCount === 0;

  const width = 1080;
  const rowH = 54;
  const tableHeaderH = 48;
  const tableBlockH =
    grades.length > 0 ? 44 + tableHeaderH + grades.length * rowH + (hasRecheck ? 32 : 0) : 0;

  const height = 740 + tableBlockH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const logoImg = await loadLogoImage();

  // Outer canvas background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#F1F5F9');
  bgGrad.addColorStop(0.5, '#F8FAFC');
  bgGrad.addColorStop(1, '#ECFDF5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Main elevated card frame
  const cardX = 36;
  const cardY = 36;
  const cardW = width - 72;
  const cardH = height - 72;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Clip interior for header band & top emerald ribbon
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.clip();

  // Subtle dark/emerald accent top bar (10px)
  const topBarGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
  topBarGrad.addColorStop(0, isAllClear ? '#00B074' : '#E11D48');
  topBarGrad.addColorStop(0.55, isAllClear ? '#10B981' : '#F43F5E');
  topBarGrad.addColorStop(1, isAllClear ? '#0D9488' : '#FB7185');
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(cardX, cardY, cardW, 10);

  // Soft tinted header background
  const headerGrad = ctx.createLinearGradient(cardX, cardY + 10, cardX + cardW, cardY + 150);
  headerGrad.addColorStop(0, '#FFFFFF');
  headerGrad.addColorStop(1, isAllClear ? '#F0FDF4' : '#FFF1F2');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY + 10, cardW, 140);
  ctx.restore();

  // Header divider line
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 150);
  ctx.lineTo(cardX + cardW, cardY + 150);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  const contentX = cardX + 40;
  const contentW = cardW - 80;

  // Logo frame
  const logoSize = 80;
  const logoX = contentX;
  const logoY = cardY + 40;
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  if (logoImg) {
    ctx.drawImage(logoImg, logoX + 9, logoY + 9, logoSize - 18, logoSize - 18);
  } else {
    ctx.fillStyle = '#009A65';
    ctx.font = '800 22px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BPUT', logoX + logoSize / 2, logoY + logoSize / 2);
  }

  // Header titles
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = isAllClear ? '#009A65' : '#BE123C';
  ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('BIJU PATNAIK UNIVERSITY OF TECHNOLOGY · PROVISIONAL RECORD', logoX + logoSize + 22, cardY + 60);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 32px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('Semester Result Card', logoX + logoSize + 22, cardY + 96);

  const sessionLabel = examSession || grades[0]?.semester || 'Academic Session';
  const semText = semesterName ? `${semesterName}  ·  ${sessionLabel}` : sessionLabel;
  ctx.fillStyle = '#475569';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, semText, 530), logoX + logoSize + 22, cardY + 124);

  // Header status badge
  const badgeW = 186;
  const badgeH = 48;
  const badgeX = contentX + contentW - badgeW;
  const badgeY = cardY + 56;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
  ctx.fillStyle = isAllClear ? '#00B074' : '#E11D48';
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isAllClear ? 'ALL CLEAR' : `${backlogCount} BACKLOG`, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

  // Student Profile Box
  let cursorY = cardY + 184;
  drawRoundedRect(ctx, contentX, cursorY, contentW, 134, 20);
  ctx.fillStyle = '#FAFBFD';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  const studentName = student?.studentName || 'BPUT Student';
  const regNo = student?.rollNo || grades[0]?.rollNo || '-';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#64748B';
  ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('CANDIDATE NAME', contentX + 26, cursorY + 30);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 28px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(truncateText(ctx, studentName, contentW - 300), contentX + 26, cursorY + 62);

  // Reg No pill
  const regPillW = 248;
  const regPillX = contentX + contentW - regPillW - 24;
  const regPillY = cursorY + 22;
  drawRoundedRect(ctx, regPillX, regPillY, regPillW, 46, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 11px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REGISTRATION NO.', regPillX + regPillW / 2, regPillY + 16);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(regNo, regPillX + regPillW / 2, regPillY + 36);

  // Branch & College row
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    truncateText(ctx, `Branch: ${student?.branchName || grades[0]?.branchName || 'Engineering & Technology'}`, contentW - 52),
    contentX + 26,
    cursorY + 94
  );

  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    truncateText(ctx, `Institute: ${student?.collegeName || 'Biju Patnaik University of Technology'}`, contentW - 52),
    contentX + 26,
    cursorY + 118
  );

  // KPI Highlight Cards
  cursorY += 158;
  const gap = 18;
  const kpiW = (contentW - gap * 2) / 3;
  const kpiH = 148;

  // SGPA Card
  drawRoundedRect(ctx, contentX, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = isAllClear ? '#0F172A' : '#881337';
  ctx.fill();

  ctx.fillStyle = isAllClear ? '#94A3B8' : '#FECDD3';
  ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('SEMESTER SGPA', contentX + 24, cursorY + 34);

  ctx.fillStyle = isAllClear ? '#34D399' : '#FFFFFF';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.fillText(sgpa.toFixed(2), contentX + 24, cursorY + 94);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(`/ 10.00  ·  ~${eqvPercentage}% eqv.`, contentX + 24, cursorY + 124);

  // Credits Card
  const box2X = contentX + kpiW + gap;
  drawRoundedRect(ctx, box2X, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = '#FAFBFD';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('TOTAL CREDITS', box2X + 24, cursorY + 34);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 50px "JetBrains Mono", monospace';
  ctx.fillText(String(totalCredits), box2X + 24, cursorY + 92);

  ctx.fillStyle = '#475569';
  ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`${passedCount} of ${grades.length} papers cleared`, box2X + 24, cursorY + 124);

  // Standing Card
  const box3X = box2X + kpiW + gap;
  drawRoundedRect(ctx, box3X, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = isAllClear ? '#EBF7F0' : '#FFF1F2';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isAllClear ? '#A7F3D0' : '#FECDD3';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('RESULT STANDING', box3X + 24, cursorY + 34);

  ctx.fillStyle = isAllClear ? '#009A65' : '#BE123C';
  ctx.font = '800 34px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(isAllClear ? 'PASSED' : 'BACKLOG', box3X + 24, cursorY + 86);

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    truncateText(ctx, getDivisionLabel(sgpa, backlogCount), kpiW - 44),
    box3X + 24,
    cursorY + 124
  );

  // Mini Benchmark Spectrum Bar
  cursorY += kpiH + 20;
  const barH = 12;
  drawRoundedRect(ctx, contentX, cursorY, contentW, barH, 6);
  ctx.save();
  ctx.clip();
  const segs = [
    { w: 0.5, c: '#FDA4AF' },
    { w: 0.1, c: '#FCD34D' },
    { w: 0.1, c: '#7DD3FC' },
    { w: 0.15, c: '#5EEAD4' },
    { w: 0.15, c: '#00B074' },
  ];
  let sx = contentX;
  segs.forEach((seg) => {
    ctx.fillStyle = seg.c;
    ctx.fillRect(sx, cursorY, contentW * seg.w, barH);
    sx += contentW * seg.w;
  });
  ctx.restore();

  const markerX = contentX + Math.min(1, Math.max(0, sgpa / 10)) * contentW;
  ctx.beginPath();
  ctx.arc(markerX, cursorY + barH / 2, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Subject Grades Table
  cursorY += 36;
  if (grades.length > 0) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#64748B';
    ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`SUBJECT-WISE STATEMENT OF GRADES (${grades.length} PAPERS)`, contentX, cursorY);
    cursorY += 14;

    const tableH = tableHeaderH + grades.length * rowH;
    drawRoundedRect(ctx, contentX, cursorY, contentW, tableH, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    // Table header tint
    ctx.save();
    drawRoundedRect(ctx, contentX, cursorY, contentW, tableH, 18);
    ctx.clip();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(contentX, cursorY, contentW, tableHeaderH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(contentX, cursorY + tableHeaderH);
    ctx.lineTo(contentX + contentW, cursorY + tableHeaderH);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('CODE', contentX + 22, cursorY + tableHeaderH / 2);
    ctx.fillText('SUBJECT NAME', contentX + 162, cursorY + tableHeaderH / 2);
    ctx.textAlign = 'center';
    ctx.fillText('TYPE', contentX + contentW - 252, cursorY + tableHeaderH / 2);
    ctx.fillText('CR', contentX + contentW - 172, cursorY + tableHeaderH / 2);
    ctx.fillText('GRADE', contentX + contentW - 76, cursorY + tableHeaderH / 2);

    grades.forEach((item, idx) => {
      const ry = cursorY + tableHeaderH + idx * rowH;

      // Alternating subtle zebra tint
      if (idx % 2 === 1) {
        ctx.fillStyle = '#FAFBFD';
        ctx.fillRect(contentX + 1, ry, contentW - 2, rowH);
      }

      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(contentX, ry);
        ctx.lineTo(contentX + contentW, ry);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#F1F5F9';
        ctx.stroke();
      }

      const midY = ry + rowH / 2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#475569';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText(truncateText(ctx, item.subjectCODE || '-', 126), contentX + 22, midY);

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, item.subjectName || '-', contentW - 446), contentX + 162, midY);

      const tp = String(item.subjectTP || '').trim().toUpperCase();
      const typeLabel = tp === 'P' || tp === 'PR' ? 'Lab' : tp === 'S' ? 'Sess' : 'Theory';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = '600 13px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(typeLabel, contentX + contentW - 252, midY);

      ctx.fillStyle = '#1E293B';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText(String(item.subjectCredits ?? '-'), contentX + contentW - 172, midY);

      const bInfo = classifyBacklogGrade(item.grade, item.subjectTP);
      const pillW = 86;
      const pillH = 34;
      const pillX = contentX + contentW - 76 - pillW / 2;
      const pillY = midY - pillH / 2;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 10);
      ctx.fillStyle = bInfo.isBacklog ? '#FFF1F2' : '#EBF7F0';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = bInfo.isBacklog ? '#FECDD3' : '#A7F3D0';
      ctx.stroke();

      ctx.fillStyle = bInfo.isBacklog ? '#BE123C' : '#009A65';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      const gradeTxt = `${bInfo.isBacklog ? bInfo.displayGrade : item.grade}${
        item.recheck === 1 ? '*' : ''
      }`;
      ctx.fillText(gradeTxt, contentX + contentW - 76, midY + 1);
    });

    cursorY += tableH;
    if (hasRecheck) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#BE123C';
      ctx.font = '600 13px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('* Grade updated following official BPUT rechecking publication.', contentX, cursorY + 24);
    }
  }

  // Footer
  ctx.beginPath();
  ctx.moveTo(contentX, cardY + cardH - 64);
  ctx.lineTo(contentX + contentW, cardY + cardH - 64);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('Made with ♥ by GetPYQ  ·  getpyq.vercel.app', contentX, cardY + cardH - 30);

  ctx.textAlign = 'right';
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillStyle = '#64748B';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`Provisional Export · ${dateStr}`, contentX + contentW, cardY + cardH - 30);

  return canvas;
}

export async function generateResultCardDataUrl(
  options: ResultCardOptions
): Promise<string> {
  const canvas = await renderResultCardCanvas(options);
  return canvas.toDataURL('image/png');
}

export async function generateResultCardBlob(
  options: ResultCardOptions
): Promise<Blob> {
  const canvas = await renderResultCardCanvas(options);
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate PNG image blob'));
    }, 'image/png');
  });
}

export async function downloadResultCardPng(
  options: ResultCardOptions
): Promise<string> {
  const dataUrl = await generateResultCardDataUrl(options);
  const semTag = (options.semesterName || 'Semester').replace(/[^a-zA-Z0-9]/g, '_');
  const rollTag = (options.student?.rollNo || 'Student').replace(/[^a-zA-Z0-9]/g, '');
  const filename = `BPUT_Result_Card_${rollTag}_${semTag}.png`;

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return filename;
}
