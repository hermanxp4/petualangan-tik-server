'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../curriculum.js');
const { cleanQuestionBank, gradeRun, publicQuestionBank, questionIndex } = require('../assessment-core.js');
const bank = window.TIK_DEFAULTS.questions;

test('bank bawaan memuat 30 prompt unik dan valid dari dokumen', () => {
  const cleaned = cleanQuestionBank(bank);
  assert.equal(cleaned.length, 30);
  assert.equal(new Set(cleaned.map((question) => question.prompt)).size, 30);
  assert.equal(cleaned[0].level, 1);
  assert.equal(cleaned[9].level, 1);
  assert.equal(cleaned[10].level, 2);
  assert.equal(cleaned[29].level, 3);
});

test('penilaian tiga level menghitung 30 jawaban benar', () => {
  const answers = [];
  for (let level = 1; level <= 3; level++) {
    for (let questionNumber = 1; questionNumber <= 10; questionNumber++) {
      const index = questionIndex(level, questionNumber, bank.length);
      answers.push({ level, questionNumber, selectedIndex: bank[index].correct });
    }
  }
  const result = gradeRun(bank, 3, answers);
  assert.equal(result.total, 30);
  assert.equal(result.correct, 30);
  assert.equal(result.answers.every((answer) => answer.correct), true);
});

test('pengiriman sebagian menyimpan soal yang belum dijawab', () => {
  const result = gradeRun(bank, 1, [{ level: 1, questionNumber: 1, selectedIndex: bank[0].correct }]);
  assert.equal(result.total, 10);
  assert.equal(result.correct, 1);
  assert.equal(result.answers[1].selected, 'Belum dijawab');
  assert.equal(result.answers[1].correct, false);
});

test('server mengabaikan flag benar dari browser dan menilai indeks jawaban', () => {
  const wrongIndex = (bank[0].correct + 1) % 4;
  const result = gradeRun(bank, 1, [{ level: 1, questionNumber: 1, selectedIndex: wrongIndex, correct: true }]);
  assert.equal(result.correct, 0);
  assert.equal(result.answers[0].correct, false);
});

test('bank sesi menolak soal duplikat tanpa membedakan kapitalisasi/tanda baca', () => {
  const duplicate = bank.map((question) => ({ ...question, options: [...question.options] }));
  duplicate[1].prompt = `${duplicate[0].prompt.toUpperCase()}!`;
  assert.throws(() => cleanQuestionBank(duplicate), /duplikat/);
});

test('bank soal untuk siswa tidak mengandung kunci jawaban', () => {
  const publicBank = publicQuestionBank(bank);
  assert.equal(publicBank.length, 30);
  assert.equal(publicBank.every((question) => !Object.hasOwn(question, 'correct')), true);
  assert.deepEqual(publicBank[0].options, bank[0].options);
});
