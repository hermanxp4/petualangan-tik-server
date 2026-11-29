(function attachQuestionRandomizer(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TIK_RANDOMIZER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createQuestionRandomizer() {
  'use strict';

  function shuffle(values, random = Math.random) {
    const result = values.slice();
    for (let index = result.length - 1; index > 0; index--) {
      const sample = Math.max(0, Math.min(0.9999999999999999, Number(random()) || 0));
      const swapIndex = Math.floor(sample * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function createQuestionSets(questionBank, levelCount = 3, random = Math.random, questionLevels = 3, questionsPerLevel = 10) {
    if (!Array.isArray(questionBank) || questionBank.length === 0) throw new Error('Bank soal kosong.');
    const levels = Math.max(1, Math.min(10, Math.trunc(Number(levelCount) || 1)));
    const sets = [];

    for (let level = 1; level <= levels; level++) {
      const count = level <= questionLevels ? questionsPerLevel : 1;
      const questionNumbers = shuffle(Array.from({ length: count }, (_, index) => index + 1), random);
      sets.push(questionNumbers.map((sourceQuestionNumber) => {
        const sourceQuestionIndex = level <= questionLevels
          ? (level - 1) * questionsPerLevel + sourceQuestionNumber - 1
          : (questionLevels * questionsPerLevel + level - questionLevels - 1) % questionBank.length;
        const source = questionBank[sourceQuestionIndex % questionBank.length];
        if (!source || !Array.isArray(source.options) || source.options.length !== 4) {
          throw new Error(`Pilihan soal level ${level} nomor ${sourceQuestionNumber} tidak lengkap.`);
        }
        const sourceOptionIndexes = shuffle([0, 1, 2, 3], random);
        const question = {
          ...source,
          options: sourceOptionIndexes.map((index) => source.options[index]),
          sourceQuestionNumber,
          sourceQuestionIndex,
          sourceOptionIndexes
        };
        if (Number.isInteger(source.correct) && source.correct >= 0 && source.correct < 4) {
          question.correct = sourceOptionIndexes.indexOf(source.correct);
        } else {
          delete question.correct;
        }
        return question;
      }));
    }

    return sets;
  }

  return { shuffle, createQuestionSets };
});
