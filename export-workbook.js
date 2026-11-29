'use strict';

const ExcelJS = require('exceljs');

const NAVY = 'FF143A55';
const TEAL = 'FF0B8F83';
const PALE = 'FFEAF6F3';
const GRID = 'FFDCE7E4';

function safeText(value) {
  const text = String(value ?? '');
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function dateOrText(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? safeText(value) : date;
}

function styleTitle(sheet, range, title) {
  sheet.mergeCells(range);
  const cell = sheet.getCell(range.split(':')[0]);
  cell.value = safeText(title);
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  cell.font = { name: 'Aptos Display', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.alignment = { vertical: 'middle' };
  sheet.getRow(1).height = 32;
}

function styleHeader(row) {
  row.height = 30;
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
    cell.font = { name: 'Aptos', bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = { bottom: { style: 'medium', color: { argb: NAVY } } };
  });
}

function styleDataRows(sheet, firstRow, lastRow) {
  for (let rowNumber = firstRow; rowNumber <= lastRow; rowNumber++) {
    const row = sheet.getRow(rowNumber);
    row.alignment = { vertical: 'top', wrapText: true };
    row.eachCell((cell) => {
      cell.border = { bottom: { style: 'hair', color: { argb: GRID } } };
      if (rowNumber % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALE } };
    });
  }
}

function addMetadata(sheet, session, exportedAt) {
  sheet.getCell('A2').value = 'Kode sesi';
  sheet.getCell('B2').value = safeText(session.code);
  sheet.getCell('D2').value = 'Penilaian';
  sheet.getCell('E2').value = safeText(session.title);
  sheet.getCell('A3').value = 'Status sesi';
  sheet.getCell('B3').value = safeText(session.status === 'open' ? 'Terbuka' : 'Ditutup');
  sheet.getCell('D3').value = 'Diekspor';
  sheet.getCell('E3').value = exportedAt;
  sheet.getCell('E3').numFmt = 'dd mmm yyyy hh:mm';
  for (const address of ['A2', 'D2', 'A3', 'D3']) {
    sheet.getCell(address).font = { bold: true, color: { argb: NAVY } };
  }
}

async function createResultsWorkbook({ session, results }, exportedAt = new Date()) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PETUALANGAN TIK';
  workbook.subject = `Rekap penilaian ${safeText(session.title)}`;
  workbook.title = `Rekap nilai ${safeText(session.code)}`;
  workbook.created = exportedAt;
  workbook.modified = exportedAt;
  workbook.calcProperties.fullCalcOnLoad = false;

  const summary = workbook.addWorksheet('Ringkasan Nilai', { views: [{ state: 'frozen', ySplit: 5 }] });
  styleTitle(summary, 'A1:N1', 'REKAP NILAI · PETUALANGAN TIK');
  addMetadata(summary, session, exportedAt);
  summary.columns = [
    { width: 7 }, { width: 24 }, { width: 13 }, { width: 28 }, { width: 17 }, { width: 13 },
    { width: 15 }, { width: 17 }, { width: 12 }, { width: 12 }, { width: 13 }, { width: 18 },
    { width: 21 }, { width: 21 },
  ];
  summary.getRow(5).values = [
    'No.', 'Nama siswa', 'Kode sesi', 'Penilaian', 'Jawaban benar (server)', 'Total soal',
    'Akurasi (server)', 'Skor game*', 'Koin*', 'Sisa nyawa*', 'Selesai*', 'Status pengiriman',
    'Waktu bergabung', 'Waktu hasil',
  ];
  styleHeader(summary.getRow(5));

  const answerSheet = workbook.addWorksheet('Rincian Jawaban', { views: [{ state: 'frozen', ySplit: 5 }] });
  styleTitle(answerSheet, 'A1:I1', 'RINCIAN JAWABAN · PETUALANGAN TIK');
  addMetadata(answerSheet, session, exportedAt);
  answerSheet.columns = [
    { width: 7 }, { width: 24 }, { width: 10 }, { width: 12 }, { width: 54 },
    { width: 36 }, { width: 36 }, { width: 20 }, { width: 34 },
  ];
  answerSheet.getRow(5).values = [
    'No.', 'Nama siswa', 'Level', 'No. soal', 'Pertanyaan', 'Jawaban siswa',
    'Kunci jawaban', 'Status jawaban', 'Materi',
  ];
  styleHeader(answerSheet.getRow(5));

  const rows = Array.isArray(results) ? results : [];
  rows.forEach((result, index) => {
    const rowNumber = index + 6;
    const total = numberOrNull(result.total) ?? 0;
    const correct = numberOrNull(result.correct) ?? 0;
    const summaryRow = summary.getRow(rowNumber);
    summaryRow.values = [
      index + 1, safeText(result.name), safeText(session.code), safeText(session.title), correct,
      total, total > 0 ? correct / total : 0, numberOrNull(result.score), numberOrNull(result.coins),
      numberOrNull(result.lives), result.completed === true ? 'Ya' : result.completed === false ? 'Tidak' : '',
      result.submittedAt ? 'Terkirim' : 'Belum mengirim', dateOrText(result.joinedAt), dateOrText(result.submittedAt),
    ];
    summaryRow.getCell(7).numFmt = '0%';
    for (const column of [13, 14]) summaryRow.getCell(column).numFmt = 'dd mmm yyyy hh:mm';

    const answers = Array.isArray(result.answers) ? result.answers : [];
    const answerRows = answers.length ? answers : [{ prompt: '', selected: '', correctAnswer: '', correct: null, level: '', questionNumber: '', material: '' }];
    for (const answer of answerRows) {
      const detail = answerSheet.addRow([
        index + 1, safeText(result.name), numberOrNull(answer.level), numberOrNull(answer.questionNumber),
        safeText(answer.prompt), safeText(answer.selected || (result.submittedAt ? 'Belum ada jawaban tersimpan' : 'Belum mengirim')),
        safeText(answer.correctAnswer), answer.correct === true ? 'Benar' : answer.correct === false ? 'Salah' : (result.submittedAt ? 'Belum dijawab' : 'Belum mengirim'),
        safeText(answer.material),
      ]);
      detail.height = 30;
    }
  });

  const summaryLast = Math.max(5, rows.length + 5);
  const answerLast = Math.max(5, answerSheet.rowCount);
  styleDataRows(summary, 6, summaryLast);
  styleDataRows(answerSheet, 6, answerLast);
  summary.autoFilter = { from: { row: 5, column: 1 }, to: { row: summaryLast, column: 14 } };
  answerSheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: answerLast, column: 9 } };
  summary.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  answerSheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  summary.headerFooter.oddFooter = 'Skor game, koin, nyawa, dan status selesai dilaporkan oleh browser siswa.';
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
}

module.exports = { createResultsWorkbook };
