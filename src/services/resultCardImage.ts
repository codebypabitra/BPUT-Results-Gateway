import { BputMarksData, BputStudentDetails, classifyBacklogGrade } from '../types/bput';

export interface ResultCardOptions {
  student?: BputStudentDetails | null;
  marksData: BputMarksData;
  examSession?: string;
  semesterName?: string;
  sgpaOverride?: number;
  hideRollNo: boolean;
  hideSubjectMarks: boolean;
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
  const {
    student,
    marksData,
    examSession,
    semesterName,
    sgpaOverride,
    hideRollNo,
    hideSubjectMarks,
  } = options;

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
  const eqvPercentage = Math.max(0, (sgpa - 0.5) * 10).toFixed(1);

  const width = 1080;
  const rowH = 52;
  const tableHeaderH = 48;
  const tableBlockH =
    !hideSubjectMarks && grades.length > 0
      ? 56 + tableHeaderH + grades.length * rowH + 24
      : 0;

  const baseHeight = hideSubjectMarks ? 760 : 790 + tableBlockH;
  const height = Math.max(740, baseHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const logoImg = await loadLogoImage();

  // Background Canvas (#FAFBFD)
  ctx.fillStyle = '#FAFBFD';
  ctx.fillRect(0, 0, width, height);

  // Outer Main Card Frame
  const cardX = 32;
  const cardY = 32;
  const cardW = width - 64;
  const cardH = height - 64;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Top Header Band (#FAFCFB soft tint) clipped to top corners
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.clip();
  ctx.fillStyle = '#FAFCFB';
  ctx.fillRect(cardX, cardY, cardW, 134);
  ctx.restore();

  // Header Bottom Border
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 134);
  ctx.lineTo(cardX + cardW, cardY + 134);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Logo Box inside Header
  const logoBoxX = cardX + 36;
  const logoBoxY = cardY + 26;
  const logoBoxSize = 82;
  drawRoundedRect(ctx, logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  if (logoImg) {
    ctx.drawImage(logoImg, logoBoxX + 9, logoBoxY + 9, logoBoxSize - 18, logoBoxSize - 18);
  } else {
    ctx.fillStyle = '#009A65';
    ctx.font = '800 22px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BPUT', logoBoxX + logoBoxSize / 2, logoBoxY + logoBoxSize / 2);
  }

  // Header Text
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 28px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('BPUT Examination Result Card', logoBoxX + logoBoxSize + 24, cardY + 62);

  ctx.fillStyle = '#475569';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  const sessionLabel = examSession || grades[0]?.semester || 'Academic Session';
  const semText = semesterName
    ? `${semesterName} · ${sessionLabel}`
    : sessionLabel;
  ctx.fillText(truncateText(ctx, semText, 560), logoBoxX + logoBoxSize + 24, cardY + 96);

  // Top Right Pass/Backlog Status Badge
  const isAllClear = backlogCount === 0;
  const pillW = 190;
  const pillH = 46;
  const pillX = cardX + cardW - 36 - pillW;
  const pillY = cardY + 44;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fillStyle = isAllClear ? '#EBF7F0' : '#FFF1F2';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isAllClear ? '#86EFAC' : '#FECDD3';
  ctx.stroke();

  ctx.fillStyle = isAllClear ? '#009A65' : '#BE123C';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isAllClear ? 'ALL CLEAR' : `${backlogCount} BACKLOG`, pillX + pillW / 2, pillY + pillH / 2 + 1);

  // Student Details Section
  let cursorY = cardY + 168;
  const contentX = cardX + 36;
  const contentW = cardW - 72;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#64748B';
  ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('STUDENT ACADEMIC PROFILE', contentX, cursorY);

  cursorY += 16;
  drawRoundedRect(ctx, contentX, cursorY, contentW, 142, 18);
  ctx.fillStyle = '#FAFBFD';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Name
  const studentName = student?.studentName || 'BPUT Student';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(truncateText(ctx, studentName, contentW - 290), contentX + 24, cursorY + 46);

  // Reg No Badge (Respecting hideRollNo Privacy Toggle)
  const regDisplay = hideRollNo
    ? 'REG. NO: HIDDEN'
    : `REG: ${student?.rollNo || grades[0]?.rollNo || '-'}`;
  const regBadgeW = 246;
  drawRoundedRect(ctx, contentX + contentW - regBadgeW - 22, cursorY + 18, regBadgeW, 42, 12);
  ctx.fillStyle = hideRollNo ? '#F1F5F9' : '#EBF7F0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = hideRollNo ? '#CBD5E1' : '#A7F3D0';
  ctx.stroke();
  ctx.fillStyle = hideRollNo ? '#475569' : '#009A65';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(regDisplay, contentX + contentW - regBadgeW / 2 - 22, cursorY + 39);

  // Branch & College
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1E293B';
  ctx.font = '600 17px "Plus Jakarta Sans", Arial, sans-serif';
  const branchLine = `Branch: ${student?.branchName || grades[0]?.branchName || 'Engineering & Technology'}`;
  ctx.fillText(truncateText(ctx, branchLine, contentW - 48), contentX + 24, cursorY + 86);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "Plus Jakarta Sans", Arial, sans-serif';
  const collegeLine = `College: ${student?.collegeName || 'Biju Patnaik University of Technology'}`;
  ctx.fillText(truncateText(ctx, collegeLine, contentW - 48), contentX + 24, cursorY + 116);

  // Main KPI Highlight Strip (3 Clean Boxes)
  cursorY += 170;
  const gap = 20;
  const kpiW = (contentW - gap * 2) / 3;
  const kpiH = 176;

  // Box 1: SGPA Hero
  drawRoundedRect(ctx, contentX, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = isAllClear ? '#FAFCFB' : '#FFF1F2';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isAllClear ? '#A7F3D0' : '#FECDD3';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('SEMESTER SGPA', contentX + 24, cursorY + 38);

  ctx.fillStyle = isAllClear ? '#009A65' : '#BE123C';
  ctx.font = '800 60px "JetBrains Mono", monospace';
  ctx.fillText(sgpa.toFixed(2), contentX + 24, cursorY + 112);

  ctx.fillStyle = '#334155';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(`Out of 10.00 · ~${eqvPercentage}% Eqv.`, contentX + 24, cursorY + 148);

  // Box 2: Credits & Papers
  const box2X = contentX + kpiW + gap;
  drawRoundedRect(ctx, box2X, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = '#FAFBFD';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('TOTAL CREDITS', box2X + 24, cursorY + 38);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.fillText(String(totalCredits), box2X + 24, cursorY + 108);

  ctx.fillStyle = '#334155';
  ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`${passedCount}/${grades.length} Papers Cleared`, box2X + 24, cursorY + 148);

  // Box 3: Result Standing
  const box3X = box2X + kpiW + gap;
  drawRoundedRect(ctx, box3X, cursorY, kpiW, kpiH, 20);
  ctx.fillStyle = isAllClear ? '#EBF7F0' : '#FEF2F2';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isAllClear ? '#A7F3D0' : '#FECDD3';
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('RESULT STANDING', box3X + 24, cursorY + 38);

  ctx.fillStyle = isAllClear ? '#009A65' : '#9F1239';
  ctx.font = '800 32px "Cabinet Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(isAllClear ? 'PASSED' : 'BACKLOG', box3X + 24, cursorY + 96);

  ctx.fillStyle = '#0F172A';
  ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    truncateText(ctx, getDivisionLabel(sgpa, backlogCount), kpiW - 44),
    box3X + 24,
    cursorY + 148
  );

  cursorY += kpiH + 28;

  // Subject Grades Table (Only shown if hideSubjectMarks is false)
  if (!hideSubjectMarks && grades.length > 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`SUBJECT-WISE STATEMENT OF GRADES (${grades.length} PAPERS)`, contentX, cursorY);
    cursorY += 14;

    const tableH = tableHeaderH + grades.length * rowH;
    drawRoundedRect(ctx, contentX, cursorY, contentW, tableH, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    // Table Header Background
    ctx.save();
    drawRoundedRect(ctx, contentX, cursorY, contentW, tableH, 16);
    ctx.clip();
    ctx.fillStyle = '#FAFBFD';
    ctx.fillRect(contentX, cursorY, contentW, tableHeaderH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(contentX, cursorY + tableHeaderH);
    ctx.lineTo(contentX + contentW, cursorY + tableHeaderH);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('CODE', contentX + 20, cursorY + tableHeaderH / 2);
    ctx.fillText('SUBJECT NAME', contentX + 160, cursorY + tableHeaderH / 2);
    ctx.textAlign = 'center';
    ctx.fillText('CR', contentX + contentW - 185, cursorY + tableHeaderH / 2);
    ctx.fillText('GRADE', contentX + contentW - 76, cursorY + tableHeaderH / 2);

    grades.forEach((item, idx) => {
      const ry = cursorY + tableHeaderH + idx * rowH;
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
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(truncateText(ctx, item.subjectCODE || '-', 125), contentX + 20, midY);

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(
        truncateText(ctx, item.subjectName || '-', contentW - 380),
        contentX + 160,
        midY
      );

      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(String(item.subjectCredits ?? '-'), contentX + contentW - 185, midY);

      // Grade pill
      const bInfo = classifyBacklogGrade(item.grade, item.subjectTP);
      const badgeW = 86;
      const badgeH = 34;
      const badgeX = contentX + contentW - 76 - badgeW / 2;
      const badgeY = midY - badgeH / 2;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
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

    cursorY += tableH + 24;
  } else {
    // Privacy Compact Notice
    drawRoundedRect(ctx, contentX, cursorY, contentW, 88, 16);
    ctx.fillStyle = '#FAFBFD';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(
      'Individual subject marks hidden for privacy · Summary card ready to share',
      contentX + contentW / 2,
      cursorY + 44
    );
    cursorY += 110;
  }

  // Footer
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    'Provisional Academic Summary · Generated via BPUT Results Portal',
    contentX,
    cardY + cardH - 30
  );

  ctx.textAlign = 'right';
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(`Exported ${dateStr}`, contentX + contentW, cardY + cardH - 30);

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
  const rollTag = options.hideRollNo
    ? 'Private'
    : (options.student?.rollNo || 'Student').replace(/[^a-zA-Z0-9]/g, '');
  const filename = `BPUT_Result_Card_${rollTag}_${semTag}.png`;

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return filename;
}
