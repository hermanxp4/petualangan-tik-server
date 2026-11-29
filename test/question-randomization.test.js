'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createQuestionSets } = require('../question-randomization.js');
const { gradeRun, levelAtPosition } = require('../assessment-core.js');

function makeBank() {
  return Array.from({ length: 30 }, (_, index) => ({
    level: Math.floor(index / 10) + 1,
    questionInLevel: index % 10 + 1,
    topic: 'Materi TIK',
    material: 'Materi TIK',
    prompt: `Pertanyaan unik nomor ${index + 1}?`,
    options: ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'],
    correct: index % 4
  }));
}

test('setiap level memakai semua soal sekali dan urutannya dapat berbeda antar pemain', () => {
  const bank = makeBank();
  const reverseLike = createQuestionSets(bank, 3, () => 0, 3, 10);
  const canonical = createQuestionSets(bank, 3, () => 0.999999, 3, 10);

  assert.deepEqual(reverseLike[0].map((question) => question.sourceQuestionNumber).sort((a, b) => a - b), Array.from({ length: 10 }, (_, index) => index + 1));
  assert.notDeepEqual(reverseLike[0].map((question) => question.sourceQuestionNumber), canonical[0].map((question) => question.sourceQuestionNumber));
  assert.equal(reverseLike[1].length, 10);
  assert.equal(reverseLike[2].length, 10);
});

test('setiap opsi tampil sekali dan indeks kunci dipetakan kembali ke bank asli', () => {
  const bank = makeBank();
  const randomized = createQuestionSets(bank, 3, () => 0, 3, 10);
  for (let levelIndex = 0; levelIndex < randomized.length; levelIndex++) {
    for (const question of randomized[levelIndex]) {
      const source = bank[question.sourceQuestionIndex];
      assert.deepEqual(question.options.slice().sort(), source.options.slice().sort());
      assert.equal(question.options[question.correct], source.options[source.correct]);
      assert.equal(question.sourceOptionIndexes[question.correct], source.correct);
      assert.deepEqual(question.sourceOptionIndexes.slice().sort(), [0, 1, 2, 3]);
    }
  }
});

test('jawaban yang dipetakan tetap dinilai benar oleh kunci bank kanonis', () => {
  const bank = makeBank();
  const randomized = createQuestionSets(bank, 3, () => 0, 3, 10);
  const answers = randomized.flatMap((questions, levelIndex) => questions.map((question) => ({
    level: levelIndex + 1,
    questionNumber: question.sourceQuestionNumber,
    selectedIndex: question.sourceOptionIndexes[question.correct]
  })));
  const result = gradeRun(bank, 3, answers);
  assert.equal(result.correct, 30);
  assert.equal(result.total, 30);
});

test('progres server tetap berurutan antarlevel walau urutan soal dalam level diacak', () => {
  assert.equal(levelAtPosition(0, 3), 1);
  assert.equal(levelAtPosition(9, 3), 1);
  assert.equal(levelAtPosition(10, 3), 2);
  assert.equal(levelAtPosition(19, 3), 2);
  assert.equal(levelAtPosition(20, 3), 3);
  assert.equal(levelAtPosition(29, 3), 3);
  assert.equal(levelAtPosition(30, 3), 0);
});
