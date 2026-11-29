'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { getPool, ensureSchema } = require('./db');
const { cleanQuestionBank, gradeRun, publicSession, questionIndex, levelAtPosition } = require('./assessment-core');
const { createResultsWorkbook } = require('./export-workbook');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 512 * 1024;
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const STATIC_FILES = new Map([
  ['/index.html', 'index.html'], ['/styles.css', 'styles.css'], ['/game.js', 'game.js'],
  ['/renderer.js', 'renderer.js'], ['/curriculum.js', 'curriculum.js'], ['/question-randomization.js', 'question-randomization.js'], ['/logo.svg', 'logo.svg'],
  ['/teacher.js', 'teacher.js'], ['/teacher.css', 'teacher.css'], ['/teacher.html', 'teacher.html'], ['/manus-routes.json', 'manus-routes.json'], ['/assets/question-06-mouse.png', 'assets/question-06-mouse.png'], ['/assets/question-07-keyboard.png', 'assets/question-07-keyboard.png'], ['/assets/question-08-cpu.png', 'assets/question-08-cpu.png'], ['/assets/question-09-printer.png', 'assets/question-09-printer.png'], ['/assets/question-10-laptop.png', 'assets/question-10-laptop.png'], ['/assets/question-26-30-mouse-diagram.png', 'assets/question-26-30-mouse-diagram.png']
]);

// CACHE FILE STATIS — dibaca dari disk sekali (saat pertama diminta), lalu dilayani
// dari memori. Saat 100 anak memuat game bersamaan, ini menghilangkan ~1.100 kali
// baca disk. Railway me-restart proses di tiap deploy, jadi cache selalu segar.
const STATIC_CACHE = new Map();
function contentTypeFor(file) {
  const extension = path.extname(file);
  return extension === '.html' ? 'text/html; charset=utf-8' : extension === '.css' ? 'text/css; charset=utf-8' : extension === '.js' ? 'text/javascript; charset=utf-8' : extension === '.json' ? 'application/json; charset=utf-8' : extension === '.png' ? 'image/png' : extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg' : 'image/svg+xml';
}
function loadStaticEntry(pathname) {
  let entry = STATIC_CACHE.get(pathname);
  if (entry) return entry;
  const name = STATIC_FILES.get(pathname);
  if (!name) return null;
  const file = path.join(ROOT, name);
  let data;
  try { data = fs.readFileSync(file); } catch { return null; }
  const extension = path.extname(file);
  entry = { data, type: contentTypeFor(file), cacheControl: extension === '.html' ? 'no-store' : 'public, max-age=300' };
  STATIC_CACHE.set(pathname, entry);
  return entry;
}

// CACHE BANK SOAL PER SESI — bank tidak pernah berubah setelah sesi dibuat, jadi
// cukup di-parse + divalidasi sekali per sesi per proses. Sebelumnya tiap jawaban
// menjalankan SELECT sesi + JSON.parse + cleanQuestionBank atas 30 soal.
// Yang di-cache HANYA bank soal dan levelCount; status sesi, batas peserta, dan
// submitted_at tetap dicek ke DB seperti sebelumnya.
const SESSION_BANK_CACHE_LIMIT = 50;
const sessionBankCache = new Map();
function putSessionBank(code, levelCount, rawQuestions) {
  const bank = cleanQuestionBank(rawQuestions);
  // publicBank dibuat dari bank yang sama (tanpa kunci jawaban, seperti
  // publicQuestionBank) supaya tidak ada validasi kedua.
  const entry = { levelCount: Number(levelCount), bank, publicBank: bank.map(({ correct, ...question }) => question) };
  if (sessionBankCache.has(code)) sessionBankCache.delete(code);
  sessionBankCache.set(code, entry);
  while (sessionBankCache.size > SESSION_BANK_CACHE_LIMIT) sessionBankCache.delete(sessionBankCache.keys().next().value);
  return entry;
}
async function getSessionBank(db, code) {
  const cached = sessionBankCache.get(code);
  if (cached) return cached;
  const [rows] = await db.execute('SELECT level_count, questions FROM class_sessions WHERE code = ? LIMIT 1', [code]);
  if (!rows.length) return null;
  return putSessionBank(code, rows[0].level_count, safeJson(rows[0].questions, []));
}
function invalidateSessionBank(code) { sessionBankCache.delete(code); }
function sendJson(res, status, value, headers = {}) {
  const data = Buffer.from(JSON.stringify(value));
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': data.length, 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(data);
}
function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  const data = Buffer.from(text);
  res.writeHead(status, { 'Content-Type': contentType, 'Content-Length': data.length, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
  res.end(data);
}
function safeJson(value, fallback = null) {
  if (typeof value !== 'string') return value ?? fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}
async function loadClassResults(db, code, { includeAnswers = false, attemptId = '' } = {}) {
  const [sessions] = await db.execute('SELECT code, title, status, level_count, questions, created_at FROM class_sessions WHERE code = ? LIMIT 1', [code]);
  if (!sessions.length) return null;
  const session = publicSession(sessions[0]);
  const columns = 'id, student_name, score, coins, lives, completed, correct_answers, total_answers, joined_at, submitted_at';
  const query = includeAnswers
    ? `SELECT ${columns}, answers FROM student_attempts WHERE class_code = ?${attemptId ? ' AND id = ?' : ''} ORDER BY joined_at ASC`
    : `SELECT ${columns} FROM student_attempts WHERE class_code = ? ORDER BY joined_at ASC`;
  const [rows] = await db.execute(query, attemptId ? [code, attemptId] : [code]);
  const results = rows.map((row) => {
    const total = Number(row.total_answers) || (session.levelCount <= 3 ? session.levelCount * 10 : 30 + session.levelCount - 3);
    const correct = Number(row.correct_answers) || 0;
    return {
      id: row.id, name: row.student_name,
      score: row.score === null ? null : Number(row.score),
      coins: row.coins === null ? null : Number(row.coins),
      lives: row.lives === null ? null : Number(row.lives),
      completed: row.completed === null ? null : Boolean(row.completed),
      correct, total, percent: total ? Math.round(correct / total * 100) : 0,
      ...(includeAnswers ? { answers: safeJson(row.answers, []) } : {}),
      joinedAt: row.joined_at, submittedAt: row.submitted_at,
    };
  });
  return { session: { code: session.code, title: session.title, status: session.status, levelCount: session.levelCount }, results };
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { reject(Object.assign(new Error('Ukuran permintaan terlalu besar.'), { status: 413 })); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Format JSON tidak valid.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function tokenHash(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function randomToken() { return crypto.randomBytes(32).toString('base64url'); }
function teacherToken(req) {
  const header = String(req.headers.authorization || '');
  if (/^Bearer\s+/i.test(header)) return header.replace(/^Bearer\s+/i, '').trim();
  const cookie = String(req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('petualangan_teacher='));
  return cookie ? decodeURIComponent(cookie.slice('petualangan_teacher='.length)) : '';
}
async function requireTeacher(req) {
  const token = teacherToken(req);
  if (!token || token.length > 200) return false;
  const [rows] = await getPool().execute('SELECT token_hash FROM teacher_sessions WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP(3) LIMIT 1', [tokenHash(token)]);
  return rows.length > 0;
}
function makeCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return code;
}
function normalizeName(raw) {
  const name = String(raw || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (name.length < 1 || name.length > 24) throw Object.assign(new Error('Nama harus terdiri dari 1–24 karakter.'), { status: 400 });
  return name;
}
// FITUR 6 — PAPAN PERINGKAT KELAS: validasi kode + pemetaan baris peringkat (fungsi murni, bisa dites tanpa MySQL).
function normalizeClassCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}
function mapLeaderboardRows(rows) {
  return rows.map((row, index) => ({
    rank: index + 1,
    name: row.student_name,
    score: Number(row.score) || 0,
    correct: Number(row.correct_answers) || 0,
    coins: Number(row.coins) || 0,
    submittedAt: row.submitted_at,
  }));
}
async function readRequest(req) {
  try { return await readBody(req); }
  catch (error) { throw error.status ? error : Object.assign(new Error('Permintaan tidak dapat dibaca.'), { status: 400 }); }
}
async function handleApi(req, res, url) {
  await ensureSchema();
  const db = getPool();
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (pathname === '/api/health' && method === 'GET') {
    await db.query('SELECT 1');
    return sendJson(res, 200, { ok: true, service: 'petualangan-tik-assessment' });
  }

  if (pathname === '/api/teacher/login' && method === 'POST') {
    const body = await readRequest(req);
    const configured = process.env.TEACHER_PASSWORD || '';
    const suppliedHash = crypto.createHash('sha256').update(String(body.password || '')).digest();
    const expectedHash = crypto.createHash('sha256').update(configured).digest();
    const accepted = configured.length > 0 && crypto.timingSafeEqual(suppliedHash, expectedHash);
    if (!accepted) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      return sendJson(res, 401, { error: configured ? 'Sandi guru belum tepat.' : 'Sandi guru online belum dikonfigurasi.' });
    }
    const token = randomToken();
    await db.execute('INSERT INTO teacher_sessions (token_hash, expires_at) VALUES (?, DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 8 HOUR))', [tokenHash(token)]);
    const cookie = `petualangan_teacher=${encodeURIComponent(token)}; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=None`;
    return sendJson(res, 200, { ok: true, token, expiresIn: 28800 }, { 'Set-Cookie': cookie });
  }

  if (pathname === '/api/teacher/logout' && method === 'POST') {
    const token = teacherToken(req);
    if (token) await db.execute('DELETE FROM teacher_sessions WHERE token_hash = ?', [tokenHash(token)]);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'petualangan_teacher=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None' });
  }

  if (pathname.startsWith('/api/teacher/')) {
    if (!await requireTeacher(req)) return sendJson(res, 401, { error: 'Sesi guru berakhir. Silakan masuk kembali.' });

    if (pathname === '/api/teacher/classes' && method === 'GET') {
      const [rows] = await db.execute(`SELECT c.code, c.title, c.status, c.level_count, c.created_at,
        (SELECT COUNT(*) FROM student_attempts a WHERE a.class_code = c.code) AS student_count
        FROM class_sessions c ORDER BY c.created_at DESC LIMIT 30`);
      return sendJson(res, 200, { classes: rows.map((row) => ({ code: row.code, title: row.title, status: row.status, levelCount: Number(row.level_count), createdAt: row.created_at, studentCount: Number(row.student_count) })) });
    }

    if (pathname === '/api/teacher/classes' && method === 'POST') {
      const body = await readRequest(req);
      const title = String(body.title || '').trim().slice(0, 120);
      if (!title) return sendJson(res, 400, { error: 'Isi nama penilaian terlebih dahulu.' });
      const levelCount = Number(body.levelCount);
      if (!Number.isInteger(levelCount) || levelCount < 1 || levelCount > 3) return sendJson(res, 400, { error: 'Jumlah level harus antara 1 dan 10.' });
      let questions;
      try { questions = cleanQuestionBank(body.questions); }
      catch (error) { return sendJson(res, 400, { error: error.message }); }
      let code;
      for (let attempt = 0; attempt < 5; attempt++) {
        code = makeCode();
        try {
          await db.execute('INSERT INTO class_sessions (code, title, status, level_count, questions, student_limit) VALUES (?, ?, \'open\', ?, ?, 200)', [code, title, levelCount, JSON.stringify(questions)]);
          break;
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY' && attempt < 4) continue;
          throw error;
        }
      }
      return sendJson(res, 201, { ok: true, code, title, levelCount, studentLimit: 200 });
    }

    const classRoute = pathname.match(/^\/api\/teacher\/classes\/([A-Z0-9]{6})(?:\/(results|results\.xlsx|close))?$/);
    if (classRoute) {
      const code = classRoute[1];
      const action = classRoute[2] || '';
      if (!action && method === 'DELETE') {
        const [result] = await db.execute('DELETE FROM class_sessions WHERE code = ?', [code]);
        if (!result.affectedRows) return sendJson(res, 404, { error: 'Sesi kelas tidak ditemukan.' });
        invalidateSessionBank(code);
        return sendJson(res, 200, { ok: true, deleted: true });
      }
      if (action === 'close' && method === 'POST') {
        const [result] = await db.execute("UPDATE class_sessions SET status = 'closed', closed_at = CURRENT_TIMESTAMP(3) WHERE code = ? AND status = 'open'", [code]);
        if (!result.affectedRows) return sendJson(res, 404, { error: 'Sesi tidak ditemukan atau sudah ditutup.' });
        return sendJson(res, 200, { ok: true, status: 'closed' });
      }
      if (action === 'results.xlsx' && method === 'GET') {
        const data = await loadClassResults(db, code, { includeAnswers: true });
        if (!data) return sendJson(res, 404, { error: 'Sesi kelas tidak ditemukan.' });
        const file = await createResultsWorkbook(data);
        const filename = `rekap-nilai-${code}.xlsx`;
        res.writeHead(200, {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': file.length,
          'Cache-Control': 'no-store, private',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(file);
        return;
      }
      if (action === 'results' && method === 'GET') {
        const attemptId = String(url.searchParams.get('attempt') || '');
        const includeAnswers = url.searchParams.get('includeAnswers') === '1' || Boolean(attemptId);
        const data = await loadClassResults(db, code, { includeAnswers, attemptId });
        if (!data) return sendJson(res, 404, { error: 'Sesi kelas tidak ditemukan.' });
        return sendJson(res, 200, data);
      }
    }
    return sendJson(res, 404, { error: 'Endpoint guru tidak ditemukan.' });
  }

  if (pathname === '/api/student/join' && method === 'POST') {
    const body = await readRequest(req);
    const code = String(body.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return sendJson(res, 400, { error: 'Kode kelas harus terdiri dari 6 huruf atau angka.' });
    let name;
    try { name = normalizeName(body.name); } catch (error) { return sendJson(res, 400, { error: error.message }); }
    const conn = await db.getConnection();
    let session;
    const id = crypto.randomUUID();
    const attemptToken = randomToken();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.execute('SELECT code, title, status, level_count, questions, student_limit, created_at FROM class_sessions WHERE code = ? FOR UPDATE', [code]);
      if (!rows.length) { await conn.rollback(); return sendJson(res, 404, { error: 'Kode kelas tidak ditemukan. Periksa kembali dengan gurumu.' }); }
      session = publicSession(rows[0]);
      if (session.status !== 'open') { await conn.rollback(); return sendJson(res, 409, { error: 'Sesi ini sudah ditutup oleh guru.' }); }
      const [counts] = await conn.execute('SELECT COUNT(*) AS total FROM student_attempts WHERE class_code = ?', [code]);
      if (Number(counts[0].total) >= Number(rows[0].student_limit)) { await conn.rollback(); return sendJson(res, 409, { error: 'Sesi ini sudah mencapai batas 200 peserta.' }); }
      await conn.execute('INSERT INTO student_attempts (id, class_code, token_hash, student_name) VALUES (?, ?, ?, ?)', [id, code, tokenHash(attemptToken), name]);
      await conn.commit();
    } catch (error) {
      await conn.rollback(); throw error;
    } finally { conn.release(); }
    // Hangatkan cache bank supaya 30 jawaban berikutnya tidak perlu query sesi.
    const bankEntry = putSessionBank(code, session.levelCount, session.questions);
    return sendJson(res, 201, { ok: true, attemptId: id, attemptToken, code: session.code, title: session.title, levelCount: session.levelCount, questions: bankEntry.publicBank });
  }

  if (pathname === '/api/student/answer' && method === 'POST') {
    const body = await readRequest(req);
    const attemptToken = String(body.attemptToken || '');
    const level = Number(body.level), questionNumber = Number(body.questionNumber), selectedIndex = Number(body.selectedIndex);
    const hasPosition = Object.prototype.hasOwnProperty.call(body, 'position');
    const requestedPosition = hasPosition ? Number(body.position) : null;
    if (attemptToken.length < 32 || attemptToken.length > 200 || !Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3 || (hasPosition && (!Number.isInteger(requestedPosition) || requestedPosition < 0 || requestedPosition > 60))) return sendJson(res, 400, { error: 'Jawaban tidak valid.' });
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [attempts] = await conn.execute('SELECT id, class_code, submitted_at FROM student_attempts WHERE token_hash = ? LIMIT 1 FOR UPDATE', [tokenHash(attemptToken)]);
      if (!attempts.length) { await conn.rollback(); return sendJson(res, 404, { error: 'Upaya bermain tidak ditemukan. Periksa kode kelas.' }); }
      const attempt = attempts[0];
      if (attempt.submitted_at) { await conn.rollback(); return sendJson(res, 409, { error: 'Hasil sesi ini sudah dikirim.' }); }
      const sessionBank = await getSessionBank(conn, attempt.class_code);
      if (!sessionBank) { await conn.rollback(); return sendJson(res, 404, { error: 'Sesi kelas tidak ditemukan.' }); }
      const levelCount = sessionBank.levelCount, bank = sessionBank.bank;
      if (!Number.isInteger(level) || level < 1 || level > levelCount) { await conn.rollback(); return sendJson(res, 400, { error: 'Level soal tidak valid.' }); }
      const index = questionIndex(level, questionNumber, bank.length);
      if (index < 0) { await conn.rollback(); return sendJson(res, 400, { error: 'Nomor soal tidak valid.' }); }
      const position = hasPosition ? requestedPosition : index;
      const [countRows] = await conn.execute('SELECT COUNT(*) AS total FROM student_answers WHERE attempt_id = ?', [attempt.id]);
      const answeredCount = Number(countRows[0].total);
      const expectedLevel = levelAtPosition(answeredCount, levelCount);
      const question = bank[index];
      if (position < answeredCount) {
        const [saved] = await conn.execute('SELECT level, question_number, selected_index, is_correct FROM student_answers WHERE attempt_id = ? AND position = ? LIMIT 1', [attempt.id, position]);
        if (!saved.length || Number(saved[0].level) !== level || Number(saved[0].question_number) !== questionNumber || Number(saved[0].selected_index) !== selectedIndex) { await conn.rollback(); return sendJson(res, 409, { error: 'Soal ini sudah dijawab. Gunakan pilihan yang sama untuk mencoba mengirim ulang.' }); }
        await conn.commit();
        return sendJson(res, 200, { ok: true, correct: Boolean(saved[0].is_correct), correctAnswer: question.options[question.correct], material: question.material, alreadyAnswered: true });
      }
      if (position !== answeredCount || expectedLevel !== level) { await conn.rollback(); return sendJson(res, 409, { error: 'Jawab semua soal pada level aktif sebelum berpindah level.' }); }
      const correct = selectedIndex === question.correct;
      try {
        await conn.execute('INSERT INTO student_answers (attempt_id, position, level, question_number, selected_index, is_correct) VALUES (?, ?, ?, ?, ?, ?)', [attempt.id, position, level, questionNumber, selectedIndex, correct ? 1 : 0]);
      } catch (error) {
        // Kunci unik (attempt_id, level, question_number) menjaga soal yang sama
        // tidak tercatat dua kali; balasan 409 ini sama seperti pemeriksaan
        // duplikat sebelumnya, dan juga menangani pengiriman ganda yang berlomba.
        if (error && error.code === 'ER_DUP_ENTRY') {
          await conn.rollback();
          return sendJson(res, 409, { error: 'Soal ini sudah tercatat. Lanjutkan ke kotak soal berikutnya.' });
        }
        throw error;
      }
      await conn.commit();
      return sendJson(res, 200, { ok: true, correct, correctAnswer: question.options[question.correct], material: question.material });
    } catch (error) { await conn.rollback(); throw error; }
    finally { conn.release(); }
  }

  if (pathname === '/api/student/submit' && method === 'POST') {
    const body = await readRequest(req);
    const attemptToken = String(body.attemptToken || '');
    if (attemptToken.length < 32 || attemptToken.length > 200) return sendJson(res, 400, { error: 'Token sesi siswa tidak valid.' });
    const [rows] = await db.execute('SELECT id, class_code, submitted_at FROM student_attempts WHERE token_hash = ? LIMIT 1', [tokenHash(attemptToken)]);
    if (!rows.length) return sendJson(res, 404, { error: 'Upaya bermain tidak ditemukan. Silakan bergabung lagi menggunakan kode kelas.' });
    const row = rows[0];
    if (row.submitted_at) return sendJson(res, 200, { ok: true, alreadySubmitted: true });
    const sessionBank = await getSessionBank(db, row.class_code);
    if (!sessionBank) return sendJson(res, 404, { error: 'Sesi kelas tidak ditemukan.' });
    const [savedAnswers] = await db.execute('SELECT level, question_number AS questionNumber, selected_index AS selectedIndex FROM student_answers WHERE attempt_id = ? ORDER BY position ASC', [row.id]);
    let graded;
    try { graded = gradeRun(sessionBank.bank, sessionBank.levelCount, savedAnswers); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const run = body.run || {};
    const score = Math.max(0, Math.min(1000000, Math.trunc(Number(run.score) || 0)));
    const coins = Math.max(0, Math.min(100000, Math.trunc(Number(run.coins) || 0)));
    const lives = Math.max(0, Math.min(9, Math.trunc(Number(run.lives) || 0)));
    const completed = Boolean(run.completed);
    const [result] = await db.execute(`UPDATE student_attempts SET submitted_at = CURRENT_TIMESTAMP(3), score = ?, coins = ?, lives = ?, completed = ?, correct_answers = ?, total_answers = ?, answers = ?
      WHERE id = ? AND submitted_at IS NULL`, [score, coins, lives, completed ? 1 : 0, graded.correct, graded.total, JSON.stringify(graded.answers), row.id]);
    if (!result.affectedRows) return sendJson(res, 200, { ok: true, alreadySubmitted: true });
    return sendJson(res, 200, { ok: true, correct: graded.correct, total: graded.total, percent: graded.total ? Math.round(graded.correct / graded.total * 100) : 0 });
  }

  // FITUR 6 — PAPAN PERINGKAT KELAS: terbuka untuk siswa (tanpa login guru).
  // Hanya attempt yang sudah selesai (submitted_at tidak null) yang masuk peringkat.
  if (pathname === '/api/leaderboard' && method === 'GET') {
    const code = normalizeClassCode(url.searchParams.get('code'));
    if (!code) return sendJson(res, 400, { error: 'Kode kelas harus terdiri dari 6 huruf atau angka.' });
    const [sessions] = await db.execute('SELECT code, title, status FROM class_sessions WHERE code = ? LIMIT 1', [code]);
    if (!sessions.length) return sendJson(res, 404, { error: 'Kode kelas tidak ditemukan. Periksa kembali dengan gurumu.' });
    const [rows] = await db.execute('SELECT student_name, score, correct_answers, coins, submitted_at FROM student_attempts WHERE class_code = ? AND submitted_at IS NOT NULL ORDER BY score DESC, correct_answers DESC, submitted_at ASC LIMIT 10', [code]);
    return sendJson(res, 200, { ok: true, code: sessions[0].code, title: sessions[0].title, status: sessions[0].status, leaderboard: mapLeaderboardRows(rows) });
  }
  return sendJson(res, 404, { error: 'API tidak ditemukan.' });
}

function serveStatic(req, res, pathname) {
  if (pathname === '/guru' || pathname === '/guru/') pathname = '/teacher.html';
  if (pathname === '/') pathname = '/index.html';
  const entry = loadStaticEntry(pathname);
  if (!entry) return sendText(res, 404, 'Not found');
  res.writeHead(200, { 'Content-Type': entry.type, 'Content-Length': entry.data.length, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': entry.cacheControl });
  if (req.method === 'HEAD') return res.end();
  res.end(entry.data);
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); }
  catch { return sendText(res, 400, 'Bad request'); }
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed');
    return serveStatic(req, res, decodeURIComponent(url.pathname));
  } catch (error) {
    console.error('Request failed:', error.code || error.message || 'unknown error');
    if (res.headersSent) return res.destroy();
    const status = Number(error.status) || (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' ? 503 : 500);
    return sendJson(res, status, { error: status === 500 ? 'Terjadi kendala pada layanan. Coba kembali beberapa saat lagi.' : error.message });
  }
});

async function listen() {
  if (process.env.DATABASE_URL) {
    try { await ensureSchema(); console.log('Assessment database ready.'); }
    catch (error) { console.error('Assessment database initialization failed:', error.code || error.message); }
  }
  server.listen(PORT, '0.0.0.0', () => console.log(`PETUALANGAN TIK ready on port ${PORT}`));
}
if (require.main === module) listen();
module.exports = { normalizeClassCode, mapLeaderboardRows, getSessionBank, putSessionBank, invalidateSessionBank, loadStaticEntry, handleApi, SESSION_BANK_CACHE_LIMIT };
