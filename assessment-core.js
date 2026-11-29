'use strict';

const LEVELS_WITH_QUESTIONS = 3;
const QUESTIONS_PER_LEVEL = 10;
const MIN_QUESTIONS = LEVELS_WITH_QUESTIONS * QUESTIONS_PER_LEVEL;

function cleanQuestionBank(input) {
  if (!Array.isArray(input) || input.length < MIN_QUESTIONS || input.length > 50) {
    throw new Error('Bank soal harus memuat 30–50 soal.');
  }
  const seen = new Set();
  return input.map((raw, index) => {
    const prompt = String(raw?.prompt || '').trim().slice(0, 300);
    const key = prompt.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (key.length < 5 || seen.has(key)) throw new Error(`Pertanyaan nomor ${index + 1} kosong atau duplikat.`);
    seen.add(key);
    const options = Array.isArray(raw?.options) ? raw.options.slice(0, 4).map((item) => String(item).trim().slice(0, 240)) : [];
    if (options.length !== 4 || options.some((item) => !item)) throw new Error(`Pilihan jawaban soal nomor ${index + 1} harus berjumlah empat.`);
    const correct = Number(raw.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct > 3) throw new Error(`Kunci jawaban soal nomor ${index + 1} tidak valid.`);
    return {
      level: Math.floor(index / QUESTIONS_PER_LEVEL) + 1,
      questionInLevel: index % QUESTIONS_PER_LEVEL + 1,
      topic: String(raw.topic || 'Materi TIK').trim().slice(0, 100),
      material: String(raw.material || 'Materi TIK').trim().slice(0, 240),
      prompt,
      options,
      correct,
      image: typeof raw.image === 'string' ? raw.image.trim().slice(0, 300) : ''
    };
  });
}

function questionIndex(level, questionNumber, bankLength) {
  if (!Number.isInteger(level) || level < 1 || level > 10 || !Number.isInteger(questionNumber) || questionNumber < 1) return -1;
  if (level <= LEVELS_WITH_QUESTIONS) {
    if (questionNumber > QUESTIONS_PER_LEVEL) return -1;
    return (level - 1) * QUESTIONS_PER_LEVEL + questionNumber - 1;
  }
  if (questionNumber !== 1) return -1;
  return (MIN_QUESTIONS + level - LEVELS_WITH_QUESTIONS - 1) % bankLength;
}

function levelAtPosition(position, levelCount) {
  if (!Number.isInteger(position) || position < 0) return 0;
  const levels = Math.max(1, Math.min(3, Number(levelCount) || 1));
  let remaining = position;
  for (let level = 1; level <= levels; level++) {
    const count = level <= LEVELS_WITH_QUESTIONS ? QUESTIONS_PER_LEVEL : 1;
    if (remaining < count) return level;
    remaining -= count;
  }
  return 0;
}

function gradeRun(questionBank, levelCount, rawAnswers) {
  const bank = cleanQuestionBank(questionBank);
  const levels = Math.max(1, Math.min(3, Number(levelCount) || 1));
  const submitted = new Map();
  if (!Array.isArray(rawAnswers) || rawAnswers.length > 60) throw new Error('Format rekap jawaban tidak valid.');
  for (const answer of rawAnswers) {
    const level = Number(answer?.level);
    const number = Number(answer?.questionNumber);
    const index = questionIndex(level, number, bank.length);
    if (index < 0 || level > levels) continue;
    const selected = answer?.selectedIndex === null || answer?.selectedIndex === undefined ? null : Number(answer.selectedIndex);
    if (selected !== null && (!Number.isInteger(selected) || selected < 0 || selected > 3)) continue;
    submitted.set(`${level}:${number}`, selected);
  }
  const graded = [];
  for (let level = 1; level <= levels; level++) {
    const count = level <= LEVELS_WITH_QUESTIONS ? QUESTIONS_PER_LEVEL : 1;
    for (let questionNumber = 1; questionNumber <= count; questionNumber++) {
      const index = questionIndex(level, questionNumber, bank.length);
      const question = bank[index];
      const selectedIndex = submitted.get(`${level}:${questionNumber}`) ?? null;
      graded.push({
        level,
        questionNumber,
        topic: question.topic,
        material: question.material,
        prompt: question.prompt,
        selected: selectedIndex === null ? 'Belum dijawab' : question.options[selectedIndex],
        selectedIndex,
        correctAnswer: question.options[question.correct],
        correct: selectedIndex === question.correct
      });
    }
  }
  return { answers: graded, correct: graded.filter((answer) => answer.correct).length, total: graded.length };
}

function publicQuestionBank(input) {
  return cleanQuestionBank(input).map(({ correct, ...question }) => question);
}

function publicSession(session) {
  return {
    code: session.code,
    title: session.title,
    status: session.status,
    levelCount: Number(session.level_count),
    questions: typeof session.questions === 'string' ? JSON.parse(session.questions) : session.questions,
    createdAt: session.created_at
  };
}

module.exports = { cleanQuestionBank, gradeRun, publicQuestionBank, publicSession, questionIndex, levelAtPosition };
