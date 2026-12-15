(() => {
  const HISTORY_KEY = 'ruangtryout_history_v1';
  let deferredInstallPrompt = null;

  function qs(id) { return document.getElementById(id); }
  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch { return fallback; }
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[ch]));
  }
  function formatMode(mode) {
    const map = {full:'Simulasi Lengkap',mini:'Mini Tryout',daily:'Daily Challenge',twk:'Latihan TWK',tiu:'Latihan TIU',tkp:'Latihan TKP',penalaran:'Penalaran & Kuantitatif',literasi:'Literasi'};
    return map[mode] || mode;
  }
  function showToast(message) {
    let el = qs('rt-toast');
    if (!el) { el = document.createElement('div'); el.id='rt-toast'; el.className='rt-toast'; document.body.appendChild(el); }
    el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2200);
  }

  // Mobile navigation.
  const menuButton = qs('mobile-menu-button');
  const mobileMenu = qs('mobile-menu');
  if (menuButton && mobileMenu) {
    menuButton.addEventListener('click', () => {
      const open = !mobileMenu.classList.contains('hidden');
      mobileMenu.classList.toggle('hidden');
      qs('menu-open-icon')?.classList.toggle('hidden');
      qs('menu-close-icon')?.classList.toggle('hidden');
      menuButton.setAttribute('aria-expanded', String(!open));
    });
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
      qs('menu-open-icon')?.classList.remove('hidden');
      qs('menu-close-icon')?.classList.add('hidden');
      menuButton.setAttribute('aria-expanded','false');
    }));
  }

  // PWA.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(err => console.warn('SW:', err)));
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferredInstallPrompt = event;
    document.querySelectorAll('[data-install-app]').forEach(el => el.classList.remove('hidden'));
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    document.querySelectorAll('[data-install-app]').forEach(el => el.classList.add('hidden'));
    showToast('RuangTryout berhasil dipasang.');
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-install-app]');
    if (!button || !deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => null);
    deferredInstallPrompt = null;
    button.classList.add('hidden');
  });

  function findSavedExam() {
    const candidates = [];
    for (let i=0;i<localStorage.length;i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('ruangtryout_exam_')) continue;
      const data = readJSON(key, null);
      if (!data || !data.timeRemaining || data.timeRemaining <= 0 || !data.datasetVersion) continue;
      const meaningful = Object.keys(data.userAnswers || {}).length > 0 || Number(data.currentIndex) > 0 || (data.markedQuestions || []).length > 0 || Number(data.timeRemaining) < Number(data.durationSeconds || data.timeRemaining) - 5;
      if (!meaningful) continue;
      candidates.push({...data, storageKey:key});
    }
    return candidates.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0] || null;
  }

  function renderResume() {
    const wrap = qs('resume-exam-card');
    if (!wrap) return;
    const saved = findSavedExam();
    if (!saved) { wrap.classList.add('hidden'); return; }
    const cat = (saved.category || 'cpns').toLowerCase();
    const mode = saved.mode || 'full';
    const answered = Object.keys(saved.userAnswers || {}).length;
    const total = saved.questionsLength || 0;
    const m = Math.floor(saved.timeRemaining / 60); const s = saved.timeRemaining % 60;
    wrap.innerHTML = `
      <div class="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div class="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">↻</div>
            <div><div class="text-[10px] uppercase tracking-[.14em] font-black text-amber-700">Ujian belum selesai</div>
            <div class="mt-1 font-black text-slate-900">${cat === 'cpns' ? 'CPNS & PPPK' : 'UTBK / SNBT'} • ${escapeHtml(formatMode(mode))}</div>
            <div class="mt-1 text-xs text-slate-500">${answered}/${total} terjawab • sisa ${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}</div></div>
          </div>
          <div class="flex gap-2 shrink-0"><button type="button" data-discard-exam class="inline-flex justify-center items-center rounded-xl bg-white border border-amber-200 hover:bg-amber-100 text-amber-800 text-xs font-black px-4 py-3 transition">Buang</button><a href="exam.html?cat=${encodeURIComponent(cat)}&mode=${encodeURIComponent(mode)}" class="inline-flex justify-center items-center rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black px-4 py-3 transition">Lanjutkan Ujian →</a></div>
        </div>
      </div>`;
    wrap.classList.remove('hidden');
    wrap.querySelector('[data-discard-exam]')?.addEventListener('click', () => {
      if (!confirm('Buang ujian yang belum selesai ini? Progresnya tidak bisa dikembalikan.')) return;
      try { localStorage.removeItem(saved.storageKey); } catch { /* abaikan */ }
      wrap.classList.add('hidden');
    });
  }

  function renderLocalProgress() {
    const history = readJSON(HISTORY_KEY, []);
    const total = history.length;
    const best = total ? Math.max(...history.map(x => Number(x.score)||0)) : 0;
    const avg = total ? Math.round(history.reduce((a,x)=>a+(Number(x.score)||0),0)/total) : 0;
    const map = {'local-attempts':total,'local-best-score':best,'local-average-score':avg};
    Object.entries(map).forEach(([id,val]) => { if (qs(id)) qs(id).textContent = val; });
  }

  const STATS_CACHE_KEY = 'ruangtryout_stats_cache_v1';

  function applyStats(data) {
    // Bukti sosial yang masih kecil justru melemahkan kepercayaan:
    // sembunyikan statistik peserta sampai jumlahnya layak ditampilkan.
    const showSocial = Number(data.participants || 0) >= 20;
    ['wrap-stat-attempts','wrap-stat-participants','wrap-stat-best'].forEach(id => {
      const el = qs(id); if (el) el.classList.toggle('hidden', !showSocial);
    });
    if (qs('stat-attempts')) qs('stat-attempts').textContent = Number(data.attempts||0).toLocaleString('id-ID');
    if (qs('stat-participants')) qs('stat-participants').textContent = Number(data.participants||0).toLocaleString('id-ID');
    if (qs('stat-best')) qs('stat-best').textContent = Number(data.best||0);
    const preview = qs('leaderboard-preview');
    if (preview) {
      const top = Array.isArray(data.top) ? data.top : [];
      preview.innerHTML = top.length ? top.map((r,i)=>`<div class="flex items-center justify-between gap-3 py-3 ${i<top.length-1?'border-b border-slate-100':''}"><div class="flex items-center gap-3 min-w-0"><span class="w-8 h-8 rounded-xl ${i===0?'bg-amber-100 text-amber-700':i===1?'bg-slate-100 text-slate-600':'bg-orange-50 text-orange-700'} flex items-center justify-center text-xs font-black">${i+1}</span><span class="text-xs sm:text-sm font-bold text-slate-700 truncate">${escapeHtml(r.name||'Peserta')}</span></div><strong class="text-blue-600">${Math.round(Number(r.score)||0)}</strong></div>`).join('') : '<p class="text-xs text-slate-400 py-4">Belum ada peserta CPNS di leaderboard.</p>';
    }
  }

  async function renderRemoteStats() {
    if (!qs('stat-attempts') && !qs('leaderboard-preview')) return;
    // Render cache terakhir lebih dulu agar statistik tampil instan;
    // data segar menyusul di latar belakang (stale-while-revalidate).
    let hasCache = false;
    try {
      const cached = JSON.parse(localStorage.getItem(STATS_CACHE_KEY) || 'null');
      if (cached && typeof cached === 'object') { applyStats(cached); hasCache = true; }
    } catch { /* cache rusak: abaikan */ }
    if (typeof db === 'undefined' || !db) { if (!hasCache) renderLocalProgress(); return; }
    try {
      const snap = await db.collection('leaderboard').limit(500).get();
      const rows = snap.docs.map(doc => ({id:doc.id,...doc.data()}));
      const names = new Set(rows.map(r => String(r.name||'').trim().toLocaleLowerCase('id-ID')).filter(Boolean));
      const bestMap = new Map();
      rows.filter(r => String(r.category||'').toUpperCase()==='CPNS').forEach(r => {
        const key=String(r.name||'Peserta').trim().toLocaleLowerCase('id-ID'); const old=bestMap.get(key);
        if (!old || Number(r.score)>Number(old.score)) bestMap.set(key,r);
      });
      const data = {
        attempts: rows.length,
        participants: names.size,
        best: rows.reduce((m,r)=>Math.max(m,Number(r.score)||0),0),
        top: [...bestMap.values()].sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0)).slice(0,3)
          .map(r => ({name: r.name || 'Peserta', score: Number(r.score)||0}))
      };
      applyStats(data);
      try { localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(data)); } catch { /* penuh */ }
    } catch (err) { console.warn('Stats:',err); if (!hasCache) renderLocalProgress(); }
  }

  function renderDaily() {
    const el = qs('daily-date-label');
    if (el) el.textContent = new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
  }

  // ---------------------------------------------------------
  // Header: tautan "Pesanan" + status Plus.
  // Dipasang dari satu tempat agar konsisten di semua halaman.
  // ---------------------------------------------------------
  const PLUS_CACHE_KEY = 'ruangtryout_plus_until_v1';

  function readPlusCache() {
    try {
      const until = Number(localStorage.getItem(PLUS_CACHE_KEY));
      return Number.isFinite(until) && until > Date.now() ? until : 0;
    } catch { return 0; }
  }
  function writePlusCache(untilMs) {
    try {
      if (Number.isFinite(untilMs) && untilMs > Date.now()) localStorage.setItem(PLUS_CACHE_KEY, String(untilMs));
      else localStorage.removeItem(PLUS_CACHE_KEY);
    } catch { /* localStorage penuh/diblokir */ }
  }

  function markPlusChip(untilMs) {
    const chip = document.querySelector('[data-rt-plus-chip]');
    if (!chip) return;
    const active = Number(untilMs) > Date.now();
    chip.classList.toggle('is-on', active);
    chip.setAttribute('aria-hidden', String(!active));
    chip.title = active
      ? `Plus aktif sampai ${new Intl.DateTimeFormat('id-ID', { day:'numeric', month:'long', year:'numeric' }).format(new Date(untilMs))}`
      : '';
  }

  function mountAccountLink() {
    const header = document.querySelector('header');
    if (!header || header.querySelector('[data-rt-account]')) return;
    // Halaman yang sudah punya tautan Pesanan di navigasinya tidak perlu pill tambahan.
    if (header.querySelector('a[href="pesanan.html"]')) return;

    const link = document.createElement('a');
    link.href = 'pesanan.html';
    // Pengunjung anonim belum punya pesanan: jangan tampilkan dulu.
    if (!readPlusCache()) link.style.display = 'none';
    link.setAttribute('data-rt-account', '');
    link.className = 'rt-account-link';
    link.setAttribute('aria-label', 'Pesanan Plus dan status langganan');
    link.innerHTML = '<span>Pesanan</span><span class="rt-plus-chip" data-rt-plus-chip aria-hidden="true">Plus</span>';

    // Sisipkan sebelum kontrol paling kanan (biasanya CTA / tombol keluar).
    const bar = header.querySelector('div');
    if (!bar || bar.children.length < 2) { header.appendChild(link); return; }
    bar.insertBefore(link, bar.lastElementChild);
  }

  function refreshPlusChip() {
    // Tampilkan status dari cache lebih dulu supaya tidak berkedip.
    markPlusChip(readPlusCache());
    if (typeof auth === 'undefined' || !auth || typeof db === 'undefined' || !db) return;

    const apply = async user => {
      document.querySelectorAll('[data-rt-account], header a[href="pesanan.html"]').forEach(el => {
        el.style.display = user || readPlusCache() ? '' : 'none';
      });
      if (!user) { writePlusCache(0); markPlusChip(0); return; }
      try {
        const snap = await db.collection('entitlements').doc(user.uid).get();
        const until = snap.exists && snap.data().plusUntil?.toDate ? snap.data().plusUntil.toDate().getTime() : 0;
        writePlusCache(until);
        markPlusChip(until);
      } catch (error) {
        // Rules belum siap / offline: biarkan cache yang tampil.
        console.warn('[RuangTryout] Status Plus tidak bisa diperiksa:', error?.message || error);
      }
    };

    if (typeof auth.onAuthStateChanged === 'function') auth.onAuthStateChanged(apply);
    else apply(auth.currentUser);
  }


  function mountMobileNav() {
    const header = document.querySelector('header');
    if (!header || document.getElementById('mobile-menu-button') || header.querySelector('[data-rt-nav]')) return;
    const bar = header.querySelector('div');
    if (!bar) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-rt-nav', '');
    btn.setAttribute('aria-label', 'Buka menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.className = 'rt-nav-button';
    btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    const menu = document.createElement('nav');
    menu.className = 'rt-nav-menu hidden';
    menu.innerHTML = [
      ['index.html','Beranda'],['materi.html','Materi Belajar'],['leaderboard.html','Papan Peringkat'],
      ['progress.html','Perkembangan Saya'],['harga.html','Harga / Plus'],['about.html','Tentang Kami'],['contact.html','Kontak']
    ].map(([href,label]) => `<a href="${href}">${label}</a>`).join('');
    btn.addEventListener('click', () => {
      const open = menu.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', String(open));
    });
    bar.appendChild(btn);
    header.appendChild(menu);
  }


  function normalizeDesktopNav() {
    const header = document.querySelector('header');
    if (!header || /\/exam\.html$/.test(location.pathname)) return;
    const path = location.pathname.split('/').pop() || 'index.html';
    if (path === 'index.html' || path === '') return; // beranda punya nav sendiri
    const items = [
      ['materi.html','Materi'],['progress.html','Perkembangan'],
      ['leaderboard.html','Papan Peringkat'],['harga.html','Harga'],['about.html','Tentang']
    ];
    const activeFor = p =>
      p.startsWith('materi') || p.startsWith('panduan') || p === 'info-cpns.html' ? 'materi.html' :
      p === 'progress.html' ? 'progress.html' :
      p === 'leaderboard.html' ? 'leaderboard.html' :
      p === 'harga.html' || p === 'pesanan.html' ? 'harga.html' :
      p === 'about.html' ? 'about.html' : '';
    const active = activeFor(path);
    const html = items.map(([href,label]) =>
      `<a href="${href}" class="hover:text-blue-600 transition-colors${href===active?' text-blue-600 font-bold':''}">${label}</a>`).join('');
    let nav = header.querySelector('nav');
    if (nav) { nav.innerHTML = html; return; }
    nav = document.createElement('nav');
    nav.className = 'hidden lg:flex items-center gap-6 text-xs font-bold text-slate-500';
    nav.innerHTML = html;
    const bar = header.querySelector('div');
    if (bar && bar.children.length >= 2) bar.insertBefore(nav, bar.lastElementChild);
  }

  // Ujian layar penuh sengaja tidak diberi navigasi tambahan.
  if (!/\/exam\.html$/.test(location.pathname)) {
    mountAccountLink();
    mountMobileNav();
    normalizeDesktopNav();
    refreshPlusChip();
  }

  renderResume(); renderLocalProgress(); renderDaily(); renderRemoteStats();
  window.RuangTryoutSite = { showToast, readJSON, markPlusChip };
})();
