'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const { createResultsWorkbook } = require('../export-workbook');

const fixedTime = new Date('2026-11-14T07:00:00.000Z');

function sampleData(results) {
  return {
    session: { code: 'AB23CD', title: 'Kuis TIK Bab 1', status: 'closed', levelCount: 3 },
    results,
  };
}

test('workbook XLSX berisi lembar ringkasan dan detail jawaban yang dapat dibaca ulang', async () => {
  const payload = sampleData([
    {
      name: 'Ayu', score: 125, coins: 8, lives: 3, completed: true,
      correct: 2, total: 4, percent: 50,
      joinedAt: fixedTime, submittedAt: fixedTime,
      answers: [
        { level: 1, questionNumber: 1, prompt: 'Apa kepanjangan TIK?', selected: 'Teknologi Informasi dan Komunikasi', correctAnswer: 'Teknologi Informasi dan Komunikasi', correct: true, material: 'Pengertian TIK' },
        { level: 1, questionNumber: 2, prompt: 'Perangkat untuk mengetik?', selected: 'Monitor', correctAnswer: 'Keyboard', correct: false, material: 'Perangkat komputer' },
      ],
    },
    {
      name: '=HYPERLINK("https://example.invalid")', score: null, coins: null, lives: null,
      completed: null, correct: 0, total: 4, percent: 0,
      joinedAt: fixedTime, submittedAt: null, answers: [],
    },
  ]);

  const file = await createResultsWorkbook(payload, fixedTime);
  assert.ok(Buffer.isBuffer(file));
  assert.equal(file.subarray(0, 2).toString('ascii'), 'PK');

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file);
  assert.deepEqual(workbook.worksheets.map((sheet) => sheet.name), ['Ringkasan Nilai', 'Rincian Jawaban']);

  const summary = workbook.getWorksheet('Ringkasan Nilai');
  assert.equal(summary.getCell('B6').value, 'Ayu');
  assert.equal(summary.getCell('E6').value, 2);
  assert.equal(summary.getCell('F6').value, 4);
  assert.equal(summary.getCell('G6').value, 0.5);
  assert.equal(summary.getCell('L6').value, 'Terkirim');
  assert.equal(summary.getCell('B7').value, "'=HYPERLINK(\"https://example.invalid\")");
  assert.equal(summary.getCell('L7').value, 'Belum mengirim');

  const details = workbook.getWorksheet('Rincian Jawaban');
  assert.equal(details.getCell('F6').value, 'Teknologi Informasi dan Komunikasi');
  assert.equal(details.getCell('H6').value, 'Benar');
  assert.equal(details.getCell('H7').value, 'Salah');
  assert.equal(details.getCell('B8').value, "'=HYPERLINK(\"https://example.invalid\")");
  assert.equal(details.getCell('H8').value, 'Belum mengirim');
});

test('workbook tetap dapat dibuat untuk sesi yang belum memiliki peserta', async () => {
  const file = await createResultsWorkbook(sampleData([]), fixedTime);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file);
  assert.equal(workbook.getWorksheet('Ringkasan Nilai').getCell('A5').value, 'No.');
  assert.equal(workbook.getWorksheet('Rincian Jawaban').getCell('H5').value, 'Status jawaban');
});


test('workbook memuat rekap 200 peserta dan 40 butir tanpa kehilangan baris', async () => {
  const results = Array.from({ length: 200 }, (_, studentIndex) => ({
    name: `Siswa ${String(studentIndex + 1).padStart(3, '0')}`,
    score: 100 + studentIndex, coins: 4, lives: 2, completed: true,
    correct: 32, total: 40, percent: 80,
    joinedAt: fixedTime, submittedAt: fixedTime,
    answers: Array.from({ length: 40 }, (_, questionIndex) => ({
      level: questionIndex < 33 ? Math.floor(questionIndex / 11) + 1 : questionIndex - 29,
      questionNumber: questionIndex < 33 ? questionIndex % 11 + 1 : 1,
      prompt: `Pertanyaan ${questionIndex + 1}`,
      selected: `Pilihan ${questionIndex % 4 + 1}`,
      correctAnswer: 'Pilihan benar',
      correct: questionIndex < 32,
      material: 'Materi TIK',
    })),
  }));
  const file = await createResultsWorkbook(sampleData(results), fixedTime);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file);
  assert.equal(workbook.getWorksheet('Ringkasan Nilai').getCell('B205').value, 'Siswa 200');
  assert.equal(workbook.getWorksheet('Rincian Jawaban').getCell('B8005').value, 'Siswa 200');
  assert.equal(workbook.getWorksheet('Rincian Jawaban').getCell('D8005').value, 1);
});
