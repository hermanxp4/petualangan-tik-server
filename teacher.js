'use strict';
(() => {
  const TOKEN_KEY = 'petualanganTik.teacherSession.v1';
  const $ = (id) => document.getElementById(id);
  let refreshTimer;
  const token = () => sessionStorage.getItem(TOKEN_KEY) || '';
  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const response = await fetch(path, { ...options, headers, cache: 'no-store' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && path !== '/api/teacher/login') logout(false);
      throw new Error(data.error || 'Permintaan belum berhasil. Coba lagi.');
    }
    return data;
  }
  async function downloadXlsx(code, button) {
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Menyiapkan…';
    try {
      const response = await fetch(`/api/teacher/classes/${encodeURIComponent(code)}/results.xlsx`, {
        headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store',
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) logout(false);
        throw new Error(data.error || 'File Excel belum dapat diunduh. Silakan coba lagi.');
      }
      const type = response.headers.get('content-type') || '';
      if (!type.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')) {
        throw new Error('Server tidak mengirim file Excel yang valid.');
      }
      const blob = await response.blob();
      if (!blob.size) throw new Error('File Excel kosong. Silakan coba lagi.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `rekap-nilai-${code}.xlsx`; link.hidden = true;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      message(`Rekap Excel sesi ${code} berhasil diunduh.`);
    } catch (error) {
      message(error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }
  function message(text, isError = false) {
    const el = $('message'); el.textContent = text; el.classList.toggle('error', isError); el.hidden = !text;
  }
  function toggleDashboard(signedIn) {
    $('loginPanel').hidden = signedIn; $('dashboard').hidden = !signedIn;
    if (signedIn) { loadClasses(); clearInterval(refreshTimer); refreshTimer = setInterval(loadClasses, 7000); }
    else clearInterval(refreshTimer);
  }
  function logout(callServer = true) {
    if (callServer && token()) api('/api/teacher/logout', { method: 'POST', body: '{}' }).catch(() => {});
    sessionStorage.removeItem(TOKEN_KEY); toggleDashboard(false);
  }
  function escapeHtml(value) { const el = document.createElement('span'); el.textContent = String(value ?? ''); return el.innerHTML; }
  function csvCell(value) {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  }
  function exportCsv(session, results) {
    const rows = [['Nama siswa','Kode sesi','Penilaian','Skor game (laporan siswa)','Jawaban benar (server)','Total soal','Persentase benar (server)','Koin (laporan siswa)','Sisa nyawa (laporan siswa)','Status selesai (laporan siswa)','Waktu kirim','Level','Nomor soal','Pertanyaan','Jawaban siswa','Kunci jawaban','Status jawaban']];
    for (const result of results) {
      const answers = result.answers.length ? result.answers : [{ level:'', questionNumber:'', prompt:'', selected:'Belum mengirim', correctAnswer:'', correct:null }];
      for (const answer of answers) rows.push([result.name,session.code,session.title,result.score,result.correct,result.total,`${result.percent}%`,result.coins,result.lives,result.completed?'Ya':'Tidak',result.submittedAt,answer.level,answer.questionNumber,answer.prompt,answer.selected,answer.correctAnswer,answer.correct===true?'Benar':answer.correct===false?'Salah':'Belum dijawab']);
    }
    const blob = new Blob(['\ufeff' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `hasil-${session.code}.csv`; link.click(); URL.revokeObjectURL(link.href);
  }
  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
  }
  async function showAttemptRecap(code, attemptId, row, button) {
    const current = row.nextElementSibling;
    if (current?.classList.contains('answer-detail-row')) { current.remove(); button.textContent = 'Rekap'; return; }
    button.disabled = true; button.textContent = 'Memuat…';
    try {
      const { results } = await api(`/api/teacher/classes/${encodeURIComponent(code)}/results?attempt=${encodeURIComponent(attemptId)}`);
      const answers = results[0]?.answers || [];
      const detailRow = document.createElement('tr'); detailRow.className = 'answer-detail-row';
      const cell = document.createElement('td'); cell.colSpan = 7;
      const list = document.createElement('ol');
      for (const answer of answers) { const entry = document.createElement('li'); entry.textContent = `Level ${answer.level} · Soal ${answer.questionNumber}: ${answer.prompt} — jawaban siswa: ${answer.selected}; kunci: ${answer.correctAnswer} (${answer.correct ? 'benar' : 'salah'})`; list.append(entry); }
      cell.append(list); detailRow.append(cell); row.after(detailRow); button.textContent = 'Tutup rekap';
    } catch (error) { message(error.message, true); button.textContent = 'Rekap'; }
    finally { button.disabled = false; }
  }
  async function showResults(code, session, card) {
    const body = card.querySelector('tbody');
    try {
      const { results } = await api(`/api/teacher/classes/${encodeURIComponent(code)}/results`);
      body.replaceChildren();
      $('count-' + code).textContent = `${results.length} SISWA`;
      for (const item of results) {
        const row = document.createElement('tr');
        const values = [item.name, `${item.correct}/${item.total}`, item.percent, item.score ?? '—', item.coins ?? '—', item.lives ?? '—', item.submittedAt ? formatDate(item.submittedAt) : 'Belum mengirim'];
        for (let i = 0; i < values.length; i++) {
          const cell = document.createElement('td');
          if (i === 2 && item.submittedAt) { const badge = document.createElement('span'); badge.className = 'score-pill'; badge.textContent = `${values[i]}%`; cell.append(badge); }
          else cell.textContent = String(values[i]);
          row.append(cell);
        }
        if (item.submittedAt) {
          const recap = document.createElement('button'); recap.className = 'small-button recap-button'; recap.type = 'button'; recap.textContent = 'Rekap';
          recap.addEventListener('click', () => showAttemptRecap(code, item.id, row, recap));
          row.cells[0].append(document.createTextNode(' '), recap);
        }
        body.append(row);
      }
      if (!results.length) { const row = document.createElement('tr'); const cell = document.createElement('td'); cell.colSpan = 7; cell.className = 'empty-state'; cell.textContent = 'Belum ada siswa bergabung. Bagikan kode kelas untuk memulai.'; row.append(cell); body.append(row); }
      card.querySelector('.export-button').onclick = async (event) => {
        const button = event.currentTarget; button.disabled = true;
        try { const detailed = await api(`/api/teacher/classes/${encodeURIComponent(code)}/results?includeAnswers=1`); exportCsv(session, detailed.results); }
        catch (error) { message(error.message, true); }
        finally { button.disabled = false; }
      };
      card.querySelector('.xlsx-export-button').onclick = (event) => downloadXlsx(code, event.currentTarget);
    } catch (error) { message(error.message, true); }
  }
  function renderClass(session) {
    const card = document.createElement('article'); card.className = 'class-card';
    const head = document.createElement('div'); head.className = 'class-head';
    const titleWrap = document.createElement('div');
    const title = document.createElement('h3'); title.textContent = session.title;
    const meta = document.createElement('div'); meta.className = 'class-meta'; meta.innerHTML = `<span id="count-${escapeHtml(session.code)}">${Number(session.studentCount) || 0} SISWA</span> · ${session.levelCount} LEVEL · DIBUAT ${escapeHtml(formatDate(session.createdAt))} · <span class="${session.status === 'open' ? 'status-open' : 'status-closed'}">${session.status === 'open' ? 'TERBUKA' : 'DITUTUP'}</span>`;
    titleWrap.append(title, meta);
    const right = document.createElement('div'); right.className = 'class-actions';
    const code = document.createElement('span'); code.className = 'code'; code.textContent = session.code;
    const copy = document.createElement('button'); copy.className = 'small-button'; copy.type = 'button'; copy.textContent = 'Salin kode'; copy.onclick = async () => { try { await navigator.clipboard.writeText(session.code); message(`Kode ${session.code} disalin.`); } catch { message(`Kode kelas: ${session.code}`); } };
    const csv = document.createElement('button'); csv.className = 'small-button export-button'; csv.type = 'button'; csv.textContent = 'Unduh CSV';
    const xlsx = document.createElement('button'); xlsx.className = 'small-button xlsx-export-button'; xlsx.type = 'button'; xlsx.textContent = 'Unduh Excel'; xlsx.title = 'Unduh laporan Excel (.xlsx)';
    right.append(code, copy, csv, xlsx);
    if (session.status === 'open') { const close = document.createElement('button'); close.className = 'danger-button'; close.type = 'button'; close.textContent = 'Tutup sesi'; close.onclick = async () => { if (!confirm(`Tutup sesi ${session.code}? Siswa baru tidak bisa bergabung, tetapi hasil tetap tersimpan.`)) return; try { await api(`/api/teacher/classes/${session.code}/close`, { method: 'POST', body: '{}' }); await loadClasses(); message(`Sesi ${session.code} ditutup.`); } catch (error) { message(error.message, true); } }; right.append(close); }
    const del = document.createElement('button'); del.className = 'danger-button'; del.type = 'button'; del.textContent = 'Hapus sesi'; del.onclick = async () => { if (!confirm(`Hapus sesi ${session.code} beserta seluruh nama dan hasil siswa? Tindakan ini tidak dapat dibatalkan.`)) return; try { await api(`/api/teacher/classes/${session.code}`, { method: 'DELETE' }); await loadClasses(); message(`Sesi ${session.code} dan datanya dihapus.`); } catch (error) { message(error.message, true); } }; right.append(del);
    head.append(titleWrap, right);
    const wrap = document.createElement('div'); wrap.className = 'table-wrap';
    const table = document.createElement('table'); table.className = 'results-table';
    table.innerHTML = '<thead><tr><th>NAMA SISWA</th><th>BENAR</th><th>NILAI</th><th>SKOR GAME</th><th>KOIN</th><th>NYAWA</th><th>STATUS / WAKTU</th></tr></thead><tbody></tbody>';
    wrap.append(table); card.append(head, wrap);
    const instructions = document.createElement('p'); instructions.className = 'class-meta'; instructions.style.padding = '0 18px 12px'; instructions.textContent = `Siswa: buka game PETUALANGAN TIK, isi nama, masukkan kode ${session.code}, lalu bermain.`; card.append(instructions);
    $('classes').append(card); showResults(session.code, session, card);
  }
  async function loadClasses() {
    if (!token()) return;
    try {
      const { classes } = await api('/api/teacher/classes'); $('classes').replaceChildren();
      if (!classes.length) { const empty = document.createElement('div'); empty.className = 'panel empty-state'; empty.textContent = 'Belum ada sesi penilaian. Buat sesi pertama di atas.'; $('classes').append(empty); return; }
      for (const item of classes) renderClass(item);
    } catch (error) { message(error.message, true); }
  }
  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault(); const button = event.currentTarget.querySelector('button'); button.disabled = true; $('loginError').hidden = true;
    try { const result = await api('/api/teacher/login', { method: 'POST', body: JSON.stringify({ password: $('teacherPassword').value }) }); sessionStorage.setItem(TOKEN_KEY, result.token); $('teacherPassword').value = ''; toggleDashboard(true); }
    catch (error) { $('loginError').textContent = error.message; $('loginError').hidden = false; }
    finally { button.disabled = false; }
  });
  $('createForm').addEventListener('submit', async (event) => {
    event.preventDefault(); const button = event.currentTarget.querySelector('button'); button.disabled = true;
    try {
      const settings = JSON.parse(localStorage.getItem('petualanganTik.settings.v1') || '{}');
      const questions = Array.isArray(settings.questions) ? settings.questions : window.TIK_DEFAULTS.questions;
      const levelCount = Number($('sessionLevels').value || settings.levelCount || 3);
      const result = await api('/api/teacher/classes', { method: 'POST', body: JSON.stringify({ title: $('sessionTitle').value.trim(), levelCount, questions }) });
      $('sessionTitle').value = ''; await loadClasses(); message(`Sesi dibuat. Kode kelas ${result.code} siap dibagikan.`);
    } catch (error) { message(error.message, true); }
    finally { button.disabled = false; }
  });
  $('logoutButton').addEventListener('click', () => logout());
  if (token()) { toggleDashboard(true); } else toggleDashboard(false);
})();
