(() => {
  const API = location.hostname.endsWith('github.io') ? 'https://che-mini-pc.tailca7b67.ts.net' : '';
  const $ = (id) => document.getElementById(id);
  let data = { days: [] };
  let current = 0;
  let query = '';

  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function dayLabel(day) {
    const d = new Date(day.date + 'T12:00:00');
    const wd = d.toLocaleDateString('fr-FR', { weekday: 'long' });
    const dm = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    if (day.date === new Date().toISOString().slice(0, 10)) return 'Aujourd’hui';
    return wd.charAt(0).toUpperCase() + wd.slice(1) + ' ' + dm;
  }

  function renderDays() {
    const nav = $('days');
    nav.innerHTML = '';
    data.days.forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'day' + (i === current ? ' on' : '');
      b.innerHTML = `<strong>${esc(dayLabel(d))}</strong> . ${d.matches.length}`;
      b.onclick = () => { current = i; renderDays(); renderList(); };
      nav.appendChild(b);
    });
  }

  function matchesQuery(m) {
    if (!query) return true;
    const hay = [m.match, m.competition, ...(m.channels_fr || []), ...(m.channels_intl || [])].join(' ').toLowerCase();
    return hay.includes(query);
  }

  function renderList() {
    const day = data.days[current];
    const list = $('list');
    list.innerHTML = '';
    $('status').hidden = true;
    if (!day) { $('status').hidden = false; $('status').textContent = 'Aucun jour disponible.'; return; }
    const items = day.matches.filter(matchesQuery);
    if (!items.length) {
      $('status').hidden = false;
      $('status').textContent = query ? 'Aucun match ne correspond à ce filtre pour ce jour.' : 'Aucun match ce jour.';
      return;
    }
    for (const m of items) {
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <div class="when">
          <div class="time">${esc(m.time)}</div>
          <div class="comp">${esc(m.competition || 'Match')}</div>
        </div>
        <div>
          <div class="teams">${esc(m.match)}</div>
          <div class="chans">
            <span class="lbl">En France</span>
            ${(m.channels_fr || []).map(c => `<span class="chip fr">${esc(c)}</span>`).join('') || '<span class="chip">à confirmer</span>'}
            <span class="lbl" style="margin-top:6px">Diffuseurs étrangers (habituels)</span>
            ${(m.channels_intl || []).map(c => `<span class="chip intl">${esc(c)}</span>`).join('')}
          </div>
        </div>`;
      list.appendChild(card);
    }
  }

  async function load() {
    $('status').hidden = false;
    $('status').textContent = 'Chargement du programme…';
    try {
      const res = await fetch(`${API}/api/footao/schedule`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Erreur');
      data = { days: json.days || [] };
      // garde le jour courant si toujours dispo
      if (current >= data.days.length) current = 0;
      renderDays();
      renderList();
      $('foot').textContent = `Mis à jour : ${new Date(json.updated).toLocaleString('fr-FR')} · ${data.days.length} jours · ${data.days.reduce((n, d) => n + d.matches.length, 0)} matchs`;
    } catch (e) {
      $('status').hidden = false;
      $('status').textContent = 'Impossible de charger le programme (' + e.message + ').';
    }
  }

  $('q').addEventListener('input', (ev) => {
    query = ev.target.value.trim().toLowerCase();
    renderList();
  });

  load();
  setInterval(load, 600000);
})();
