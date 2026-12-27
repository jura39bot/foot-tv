(() => {
  const API = location.hostname.endsWith('github.io') ? 'https://che-mini-pc.tailca7b67.ts.net' : '';
  const $ = (id) => document.getElementById(id);

  let data = { days: [] };
  let current = 0;
  let query = '';
  let compFilter = '';
  let onlyFavs = false;
  let sortByComp = false;
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem('ft_favs') || '[]'); } catch (e) { favs = []; }

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const todayIso = () => new Date().toISOString().slice(0, 10);
  const favKey = (day, m) => `${day.date}|${m.time}|${m.match}`;

  /* ---------- Thème ---------- */
  try {
    const t = localStorage.getItem('ft_theme') || 'dark';
    document.documentElement.dataset.theme = t;
  } catch (e) {}
  function syncTheme() {
    const dark = document.documentElement.dataset.theme !== 'light';
    $('theme').textContent = dark ? '☾' : '☀';
  }
  syncTheme();
  $('theme').onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('ft_theme', next);
    syncTheme();
  };

  /* ---------- Horloge ---------- */
  function tickClock() {
    const d = new Date();
    $('clock').textContent = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' +
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  tickClock(); setInterval(tickClock, 30000);

  /* ---------- Statut d'un match ---------- */
  function kickoff(day, m) { return new Date(`${day.date}T${m.time}:00`); }
  function matchState(day, m) {
    const now = new Date();
    const ko = kickoff(day, m);
    const end = new Date(ko.getTime() + 115 * 60000);
    if (now >= ko && now <= end) return 'live';
    if (now > end) return 'ended';
    return 'upcoming';
  }
  function countdown(day, m) {
    const diff = kickoff(day, m) - new Date();
    if (diff <= 0) return '';
    const h = Math.floor(diff / 3600000), mn = Math.round((diff % 3600000) / 60000);
    if (h >= 24) return 'dans ' + Math.floor(h / 24) + ' j';
    if (h >= 1) return 'dans ' + h + ' h';
    return 'dans ' + Math.max(1, mn) + ' min';
  }

  /* ---------- Jours ---------- */
  function dayLabel(day) {
    if (day.date === todayIso()) return 'Aujourd’hui';
    const d = new Date(day.date + 'T12:00:00');
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function renderDays() {
    const nav = $('days');
    nav.innerHTML = '';
    data.days.forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'day' + (i === current ? ' on' : '');
      const dt = new Date(d.date + 'T12:00:00');
      b.innerHTML = `<b>${esc(dayLabel(d))}</b><small>${d.matches.length} match${d.matches.length > 1 ? 's' : ''}</small>`;
      b.onclick = () => { current = i; compFilter = ''; renderDays(); renderCompFilters(); renderList(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      nav.appendChild(b);
    });
  }

  /* ---------- Filtres compétition ---------- */
  function renderCompFilters() {
    const box = $('comps');
    box.innerHTML = '';
    const day = data.days[current];
    if (!day) return;
    const comps = [...new Set(day.matches.map((m) => m.competition).filter(Boolean))];
    if (!comps.length) return;
    const mk = (label, value) => {
      const b = document.createElement('button');
      b.className = 'fchip' + (compFilter === value ? ' on' : '');
      b.textContent = label;
      b.onclick = () => { compFilter = compFilter === value ? '' : value; renderCompFilters(); renderList(); };
      box.appendChild(b);
    };
    mk('Toutes', '');
    comps.forEach((c) => mk(c, c));
  }

  /* ---------- Liste ---------- */
  function renderList() {
    const list = $('list');
    const status = $('status');
    list.innerHTML = '';
    const days = onlyFavs ? data.days : [data.days[current]].filter(Boolean);
    if (!days.length) { status.hidden = false; status.textContent = 'Aucun jour.'; return; }
    let shown = 0;

    for (const day of days) {
      let items = day.matches.filter((m) => {
        if (compFilter && m.competition !== compFilter) return false;
        if (onlyFavs && !favs.includes(favKey(day, m))) return false;
        if (!query) return true;
        const hay = [m.match, m.competition, ...(m.channels_fr || []), ...(m.channels_intl || [])].join(' ').toLowerCase();
        return hay.includes(query);
      });
      if (!items.length) continue;

      if (onlyFavs) {
        const h = document.createElement('div');
        h.className = 'section-title';
        h.textContent = dayLabel(day);
        list.appendChild(h);
      }

      if (sortByComp) {
        items = [...items].sort((a, b) => (a.competition || 'zzz').localeCompare(b.competition || 'zzz') || a.time.localeCompare(b.time));
        let lastComp = null;
        for (const m of items) {
          if ((m.competition || 'Autres') !== lastComp) {
            lastComp = m.competition || 'Autres';
            const h = document.createElement('div');
            h.className = 'section-title';
            h.textContent = lastComp;
            list.appendChild(h);
          }
          list.appendChild(card(day, m)); shown++;
        }
      } else {
        for (const m of items) { list.appendChild(card(day, m)); shown++; }
      }
    }

    status.hidden = shown > 0;
    if (!shown) {
      status.hidden = false;
      status.textContent = onlyFavs ? 'Aucun favori pour l’instant — touchez ★ sur un match.' : 'Aucun match ne correspond à ce filtre.';
    }
  }

  function card(day, m) {
    const st = matchState(day, m);
    const el = document.createElement('article');
    el.className = 'card' + (st === 'live' ? ' live' : '') + (st === 'ended' ? ' ended' : '');
    const isFav = favs.includes(favKey(day, m));
    let badge = '';
    if (st === 'live') badge = '<span class="badge live">● Direct</span>';
    else if (st === 'upcoming') {
      const cd = countdown(day, m);
      if (cd && day.date === todayIso()) badge = `<span class="badge soon">${esc(cd)}</span>`;
    } else badge = '<div class="sub">terminé</div>';

    el.innerHTML = `
      <div class="when">
        <div class="time">${esc(m.time)}</div>
        ${badge}
      </div>
      <div>
        <div class="head">
          <div>
            <div class="teams">${esc(m.match)}</div>
            ${m.competition ? `<div class="comp">${esc(m.competition)}</div>` : ''}
          </div>
          <button class="star ${isFav ? 'on' : ''}" title="Favori">${isFav ? '★' : '☆'}</button>
        </div>
        <div class="chans">
          <span class="lbl">En France</span>
          ${(m.channels_fr || []).map((c) => `<span class="chip fr">${esc(c)}</span>`).join('') || '<span class="chip">à confirmer</span>'}
          <span class="lbl">${m.source_intl === 'indicatif' ? 'À l\'étranger (habituel — à vérifier)' : 'À l\'étranger (LiveOnSat)'}</span>
          ${(m.channels_intl || []).map((c) => `<span class="chip intl">${esc(c)}</span>`).join('')}
        </div>
      </div>`;
    el.querySelector('.star').onclick = () => {
      const key = favKey(day, m);
      if (favs.includes(key)) favs = favs.filter((k) => k !== key); else favs.push(key);
      localStorage.setItem('ft_favs', JSON.stringify(favs));
      renderList();
    };
    return el;
  }

  /* ---------- Chargement ---------- */
  async function load() {
    const status = $('status');
    status.hidden = false;
    status.textContent = 'Chargement du programme…';
    try {
      const res = await fetch(`${API}/api/footao/schedule`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'erreur');
      data = { days: json.days || [] };
      if (current >= data.days.length) current = 0;
      const idx = data.days.findIndex((d) => d.date === todayIso());
      if (idx >= 0 && !load._init) { current = idx; load._init = true; }
      renderDays(); renderCompFilters(); renderList();
      const total = data.days.reduce((n, d) => n + d.matches.length, 0);
      $('foot').textContent = `Mis à jour le ${new Date(json.updated).toLocaleString('fr-FR')} · ${data.days.length} jours · ${total} matchs`;
    } catch (e) {
      status.hidden = false;
      status.textContent = 'Impossible de charger le programme : ' + e.message;
    }
  }

  $('q').addEventListener('input', (ev) => { query = ev.target.value.trim().toLowerCase(); renderList(); });
  $('fav-toggle').onclick = () => {
    onlyFavs = !onlyFavs;
    $('fav-toggle').classList.toggle('on', onlyFavs);
    renderList();
  };
  $('sort-toggle').onclick = () => {
    sortByComp = !sortByComp;
    $('sort-toggle').classList.toggle('on', sortByComp);
    renderList();
  };

  load();
  setInterval(load, 600000);
  setInterval(() => { if (!document.hidden) renderList(); }, 60000);
})();
