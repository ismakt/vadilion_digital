'use strict';

/* ============================================================
   VADILION DIGITAL — ESPACE COMMERCIAL
   ------------------------------------------------------------
   Application d'une page, navigation par #/route.
   Données : window.VD_API (voir api.js).

   Commercial : Accueil, Apps, Services, Mes ventes, Messages, Profil
   Admin      : + Commerciaux, Ventes, Catalogue ; lit toutes les
                conversations, y compris entre commerciaux.
   ============================================================ */

(function () {
  const api  = window.VD_API;
  const root = document.getElementById('app');

  const state = {
    me: null,
    profiles: [],
    catalog: [],
    sales: [],
    channels: {},       // canal → dernier message
    channel: 'general', // conversation ouverte
    salesFilter: '',
    unsubscribe: null
  };

  /* ============================================================
     OUTILS
     ============================================================ */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }

  const fmtMoney = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
  function money(n) { return n == null || n === '' || isNaN(n) ? '—' : fmtMoney.format(Number(n)); }
  function pct(n) { return n == null || n === '' ? '—' : String(Number(n)).replace('.', ',') + ' %'; }
  function num(v) { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; }
  function fmtDate(d) {
    if (!d) return '';
    const x = new Date(d.length === 10 ? d + 'T12:00:00' : d);
    return x.toLocaleDateString('fr-BE', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtTime(d) {
    const x = new Date(d), now = new Date();
    const sameDay = x.toDateString() === now.toDateString();
    return sameDay ? x.toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' })
                   : x.toLocaleDateString('fr-BE', { day: '2-digit', month: 'short' }) + ' ' + x.toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });
  }
  function fullName(p) { return p ? ((p.first_name || '') + ' ' + (p.last_name || '')).trim() || p.login : 'Compte supprimé'; }
  function initials(p) {
    const n = fullName(p).split(/\s+/).filter(Boolean);
    return ((n[0] || '?')[0] + (n[1] ? n[1][0] : '')).toUpperCase();
  }
  function profileById(id) { return state.profiles.filter(function (p) { return p.id === id; })[0]; }
  function isAdmin() { return state.me && state.me.role === 'admin'; }

  function randomPassword() {
    const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const buf = new Uint32Array(12); crypto.getRandomValues(buf);
    return Array.prototype.map.call(buf, function (n) { return a[n % a.length]; }).join('');
  }

  const ICO = {
    out:    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    close:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    logout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 17l5-5-5-5M20 12H9M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/></svg>',
    back:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    send:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13m-5-6 6 6-6 6"/></svg>',
    plus:   '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    hash:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/></svg>'
  };

  /* Illustrations du site (assets/js/art.js) associées aux fiches */
  const ART_BY_NAME = {
    'aktam': 'courier', 'smart-in': 'map', 'prospection tool': 'route', 'city by night': 'night',
    'wasabi': 'order', 'dolce': 'booking', 'wasabi & dolce': 'direct',
    'applications & sites': 'apps', 'site vitrine': 'apps', 'outils internes': 'tools',
    'automatisation': 'flow', 'tableaux de bord': 'dash', 'programme de fidélité': 'direct'
  };
  function art(item) {
    if (!window.getArt) return '';
    const key = ART_BY_NAME[String(item.name || '').toLowerCase()] || (item.kind === 'service' ? 'tools' : 'apps');
    return window.getArt(key);
  }

  /* ============================================================
     NOTIFICATIONS & FENÊTRES
     ============================================================ */
  let toastTimer = null;
  function toast(msg, isErr) {
    const old = document.querySelector('.toast'); if (old) old.remove();
    const t = document.createElement('div');
    t.className = 'toast' + (isErr ? ' err' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 3200);
  }

  /* opts : { title, intro, body (HTML du formulaire), submit, danger, onSubmit(data, form) } */
  function modal(opts) {
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML =
      '<div class="modal-content" role="dialog" aria-modal="true">'
      + '<button type="button" class="icon-btn close" aria-label="Fermer">' + ICO.close + '</button>'
      + '<h4>' + esc(opts.title) + '</h4>'
      + (opts.intro ? '<p>' + opts.intro + '</p>' : '')
      + '<form novalidate>' + (opts.body || '')
      +   '<p class="form-error" hidden></p>'
      +   (opts.onSubmit ? '<div class="form-actions">'
      +     '<button type="button" class="btn-ghost" data-cancel>Annuler</button>'
      +     '<button type="submit" class="' + (opts.danger ? 'btn-danger' : 'btn-solid') + '">' + esc(opts.submit || 'Enregistrer') + '</button>'
      +   '</div>' : '')
      + '</form></div>';
    document.body.appendChild(wrap);

    const form = wrap.querySelector('form');
    const errEl = wrap.querySelector('.form-error');
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('.close') || e.target.closest('[data-cancel]')) close();
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!opts.onSubmit) return close();
      const btn = form.querySelector('[type=submit]');
      const data = {};
      new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
      form.querySelectorAll('input[type=checkbox]').forEach(function (c) { data[c.name] = c.checked; });
      errEl.hidden = true; btn.disabled = true;
      try {
        const keepOpen = await opts.onSubmit(data, form);
        if (!keepOpen) close();
      } catch (err) {
        errEl.textContent = err.message || String(err);
        errEl.hidden = false;
      } finally { btn.disabled = false; }
    });
    if (opts.onOpen) opts.onOpen(form);
    const first = form.querySelector('input:not([readonly]):not([type=hidden]), select, textarea');
    if (first && window.matchMedia('(min-width: 600px)').matches) first.focus();
    return { close: close, form: form };
  }

  function confirmBox(title, text, label, fn) {
    modal({ title: title, intro: text, submit: label, danger: true, onSubmit: fn });
  }

  function field(name, label, value, opts) {
    opts = opts || {};
    const attrs = (opts.type ? ' type="' + opts.type + '"' : ' type="text"')
      + (opts.required ? ' required' : '') + (opts.readonly ? ' readonly' : '')
      + (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '')
      + (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : '')
      + (opts.step ? ' step="' + opts.step + '"' : '') + (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '');
    return '<label class="field"><span>' + esc(label) + '</span><input name="' + name + '" value="' + esc(value == null ? '' : value) + '"' + attrs + ' /></label>';
  }
  function area(name, label, value, rows) {
    return '<label class="field"><span>' + esc(label) + '</span><textarea name="' + name + '" rows="' + (rows || 3) + '">' + esc(value || '') + '</textarea></label>';
  }
  function select(name, label, options, value) {
    return '<label class="field"><span>' + esc(label) + '</span><select name="' + name + '">'
      + options.map(function (o) {
          if (o.group) return '<optgroup label="' + esc(o.group) + '">' + o.items.map(function (i) {
            return '<option value="' + esc(i.value) + '"' + (String(i.value) === String(value) ? ' selected' : '') + '>' + esc(i.label) + '</option>';
          }).join('') + '</optgroup>';
          return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
        }).join('')
      + '</select></label>';
  }

  /* ============================================================
     STATISTIQUES DE VENTE
     ============================================================ */
  function commissionOf(s) {
    return s.commission_amount != null ? Number(s.commission_amount) : Math.round(Number(s.amount) * Number(s.commission_pct)) / 100;
  }
  function stats(sales) {
    const r = { count: 0, total: 0, commission: 0, paid: 0, due: 0, app: { count: 0, total: 0, commission: 0 }, service: { count: 0, total: 0, commission: 0 } };
    sales.forEach(function (s) {
      const c = commissionOf(s);
      r.count++; r.total += Number(s.amount); r.commission += c;
      if (s.status === 'commission_payee') r.paid += c; else r.due += c;
      const k = r[s.kind] || r.service;
      k.count++; k.total += Number(s.amount); k.commission += c;
    });
    return r;
  }
  function statTiles(st, scope) {
    return '<div class="stats">'
      + '<div class="stat"><span>' + (scope === 'all' ? "Chiffre d'affaires vendu" : 'Total vendu') + '</span><b>' + money(st.total) + '</b><small>' + st.count + ' vente' + (st.count > 1 ? 's' : '') + '</small></div>'
      + '<div class="stat"><span>Commissions</span><b class="gold">' + money(st.commission) + '</b><small>' + (scope === 'all' ? 'dues aux commerciaux' : 'gagnées au total') + '</small></div>'
      + '<div class="stat"><span>Déjà versé</span><b>' + money(st.paid) + '</b><small>commissions payées</small></div>'
      + '<div class="stat"><span>À percevoir</span><b>' + money(st.due) + '</b><small>' + (scope === 'all' ? 'restant à verser' : 'en attente de versement') + '</small></div>'
      + '</div>';
  }
  function statusBadge(s) {
    return s.status === 'commission_payee' ? '<span class="badge ok">Commission versée</span>' : '<span class="badge">Signée</span>';
  }

  /* ============================================================
     MESSAGERIE — non lus
     ============================================================ */
  function seenKey() { return 'vd-seen-' + (state.me ? state.me.id : ''); }
  function getSeen() { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}'); } catch (_) { return {}; } }
  function markSeen(channel) {
    const s = getSeen(); s[channel] = new Date().toISOString();
    try { localStorage.setItem(seenKey(), JSON.stringify(s)); } catch (_) {}
  }
  function isMine(channel) { return channel === 'general' || channel.indexOf(state.me.id) > -1; }
  function isUnread(channel) {
    const last = state.channels[channel];
    if (!last || last.sender_id === state.me.id || !isMine(channel)) return false;
    const seen = getSeen()[channel];
    return !seen || new Date(last.created_at) > new Date(seen);
  }
  function anyUnread() { return Object.keys(state.channels).some(isUnread); }

  /* ============================================================
     ÉCRANS HORS SESSION
     ============================================================ */
  function renderNotConfigured() {
    root.innerHTML = '<div class="login"><a class="login-brand" href="/"><img src="/images/vadiliondigital_logo.png" alt="Vadilion Digital"></a>'
      + '<div class="login-card"><h1>Espace en configuration</h1><p>L\'espace commercial sera bientôt disponible.</p></div></div>';
  }

  function renderLogin(msg) {
    stopRealtime();
    root.innerHTML =
      '<div class="login">'
      + '<a class="login-brand" href="/" aria-label="Vadilion Digital"><img src="/images/vadiliondigital_logo.png" alt="Vadilion Digital"></a>'
      + '<div class="login-card">'
      +   '<h1>Espace commercial</h1>'
      +   '<p>Connecte-toi avec l\'identifiant et le mot de passe reçus de Vadilion Digital.</p>'
      +   (api.mode === 'demo' ? '<p class="badge" style="margin-bottom:14px;border-radius:12px;line-height:1.45">Mode démo : admin, julie ou marc · mot de passe demo1234</p>' : '')
      +   '<form id="login-form" novalidate>'
      +     field('login', 'Identifiant', '', { autocomplete: 'username', required: true })
      +     field('password', 'Mot de passe', '', { type: 'password', autocomplete: 'current-password', required: true })
      +     '<p class="form-error"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p>'
      +     '<button type="submit" class="btn-solid btn-block">Se connecter</button>'
      +   '</form>'
      + '</div>'
      + '<p class="login-foot">Accès réservé aux commerciaux de Vadilion Digital. Identifiant perdu ? Contacte l\'administrateur.</p>'
      + '</div>';
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = form.querySelector('button'), err = form.querySelector('.form-error');
      const login = form.login.value.trim(), pw = form.password.value;
      if (!login || !pw) { err.textContent = 'Identifiant et mot de passe requis.'; err.hidden = false; return; }
      btn.disabled = true; btn.textContent = 'Connexion…'; err.hidden = true;
      try {
        state.me = await api.signIn(login, pw);
        await start();
      } catch (ex) {
        err.textContent = ex.message; err.hidden = false;
        btn.disabled = false; btn.textContent = 'Se connecter';
      }
    });
  }

  /* ============================================================
     STRUCTURE (en-tête, onglets)
     ============================================================ */
  function tabsFor() {
    const t = [
      ['accueil', 'Accueil'], ['apps', 'Apps'], ['services', 'Services']
    ];
    if (!isAdmin()) t.push(['ventes', 'Mes ventes']);
    t.push(['messages', 'Messages']);
    if (isAdmin()) t.push(['|'], ['admin/commerciaux', 'Commerciaux'], ['admin/ventes', 'Ventes'], ['admin/catalogue', 'Catalogue']);
    t.push(['profil', 'Profil']);
    return t;
  }

  function renderShell() {
    const me = state.me;
    root.innerHTML =
      (api.mode === 'demo' ? '<div class="demo-banner">Mode démo : données fictives, enregistrées dans ce navigateur uniquement.<button type="button" id="demo-reset">Réinitialiser</button></div>' : '')
      + '<header class="top">'
      +   '<div class="top-bar">'
      +     '<a class="brand" href="#/accueil" aria-label="Accueil de l\'espace commercial"><img src="/images/vadiliondigital_logo.png" alt=""><small>Espace commercial</small></a>'
      +     '<div class="who">'
      +       '<span class="who-name">' + esc(fullName(me)) + '</span>'
      +       (isAdmin() ? '<span class="badge">Admin</span>' : '')
      +       '<button type="button" class="icon-btn" id="logout" aria-label="Se déconnecter" title="Se déconnecter">' + ICO.logout + '</button>'
      +     '</div>'
      +   '</div>'
      +   '<nav class="tabs" id="tabs" aria-label="Sections"></nav>'
      + '</header>'
      + '<main class="page" id="page"></main>';

    document.getElementById('logout').addEventListener('click', async function () {
      await api.signOut(); state.me = null; location.hash = ''; renderLogin();
    });
    const reset = document.getElementById('demo-reset');
    if (reset) reset.addEventListener('click', function () { api.resetDemo(); location.hash = ''; location.reload(); });
    renderTabs();
  }

  function renderTabs() {
    const nav = document.getElementById('tabs'); if (!nav) return;
    const cur = currentRoute();
    nav.innerHTML = tabsFor().map(function (t) {
      if (t[0] === '|') return '<span class="sep" aria-hidden="true"></span>';
      const dot = t[0] === 'messages' && anyUnread() ? '<span class="dot" aria-label="Nouveaux messages"></span>' : '';
      return '<a href="#/' + t[0] + '"' + (cur === t[0] ? ' class="is-on" aria-current="page"' : '') + '>' + esc(t[1]) + dot + '</a>';
    }).join('');
    const on = nav.querySelector('.is-on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function currentRoute() {
    const r = (location.hash || '').replace(/^#\/?/, '') || 'accueil';
    const allowed = tabsFor().map(function (t) { return t[0]; });
    return allowed.indexOf(r) > -1 ? r : 'accueil';
  }

  /* ============================================================
     PAGES
     ============================================================ */
  const SOLUTIONS = [
    { art: 'tools', name: 'Applications internes',
      lead: 'Votre propre outil de gestion, pensé pour votre façon de travailler.',
      label: 'Application sur mesure :', text: "tâches automatisées, suivi de l'activité, stocks, plannings et plus." },
    { art: 'apps', name: 'Business Essentials',
      lead: 'Une présence en ligne à la hauteur de votre établissement.',
      label: 'Site web moderne :', text: 'présentation soignée, prise de rendez-vous, espace clients et plus.' }
  ];

  function pageAccueil(el) {
    const me = state.me;
    const st = stats(state.sales);
    el.innerHTML =
      '<div class="page-head"><span class="kicker">Espace commercial</span>'
      + '<h1>Bonjour ' + esc(me.first_name || me.login) + '.</h1>'
      + '<p>Tout ce qu\'il faut pour présenter Vadilion Digital : nos solutions, les apps prêtes à montrer, les prix et tes commissions.</p></div>'

      + '<div class="core">'
      +   '<h2>Notre métier : le développement de solutions sur mesure pour les entreprises.</h2>'
      +   '<p>On part du besoin de l\'entreprise, pas d\'un produit à placer. Nous adaptons la technologie à ses besoins pour résoudre ses problématiques, automatiser ses tâches et faciliter son quotidien.</p>'
      +   '<p>Les apps publiées sont là pour faciliter tes rendez-vous : du concret à montrer tout de suite. Mais ce qu\'on vend avant tout, c\'est notre capacité à construire ce dont le client a besoin.</p>'
      +   '<ul><li>Apps internes</li><li>Apps pour les clients de l\'entreprise</li><li>Programmes de fidélité</li><li>Sites vitrines</li><li>Automatisation des processus</li><li>Tableaux de bord</li></ul>'
      + '</div>'

      + '<section class="section"><h2>' + (isAdmin() ? "Vue d'ensemble des ventes" : 'Tes ventes') + '</h2>'
      +   '<p class="sub">' + (isAdmin() ? 'Toutes les ventes enregistrées, tous commerciaux confondus.' : 'Mis à jour par Vadilion Digital à chaque vente signée.') + '</p>'
      +   statTiles(st, isAdmin() ? 'all' : 'me')
      + '</section>'

      + '<section class="section"><h2>Ce que nous proposons</h2><p class="sub">Les mêmes solutions que sur vadiliondigital.be, pour garder le même discours.</p>'
      +   '<div class="grid">' + SOLUTIONS.map(function (s) {
            return '<article class="card"><div class="thumb">' + (window.getArt ? window.getArt(s.art) : '') + '</div>'
              + '<div class="card-body"><h3>' + esc(s.name) + '</h3><p class="line">' + esc(s.lead) + '</p><p class="line"><b style="color:var(--gold-light);font-weight:600">' + esc(s.label) + '</b> ' + esc(s.text) + '</p></div></article>';
          }).join('') + '</div>'
      + '</section>'

      + '<section class="section"><h2>Pour aller plus loin</h2>'
      +   '<div class="card-actions" style="max-width:640px">'
      +     '<a class="btn-solid" href="#/apps">Les apps à présenter</a>'
      +     '<a class="btn-ghost" href="#/services">Services & prix</a>'
      +     '<a class="btn-ghost" href="#/messages">Messages</a>'
      +   '</div>'
      + '</section>';
  }

  function catalogCard(c) {
    const url = safeUrl(c.url);
    const perSale = c.price != null && c.commission_pct != null ? Math.round(c.price * c.commission_pct) / 100 : null;
    return '<article class="card">'
      + '<div class="thumb">' + art(c) + '</div>'
      + '<div class="card-body">'
      +   '<h3>' + esc(c.name) + (isAdmin() && !c.published ? ' <span class="badge muted">Masquée</span>' : '') + '</h3>'
      +   (c.tagline ? '<p class="line">' + esc(c.tagline) + '</p>' : '')
      +   (c.description ? '<p class="desc">' + esc(c.description) + '</p>' : '')
      +   '<div class="price">'
      +     '<span class="amount">' + (c.price != null ? money(c.price) : 'Sur devis') + '</span>'
      +     '<span class="note">' + esc(c.price_note || 'HTVA') + '</span>'
      +     '<span class="com"><span>Ta commission : <b>' + pct(c.commission_pct) + '</b></span>'
      +       (perSale != null ? '<span>soit <b>' + money(perSale) + '</b> par vente</span>' : '') + '</span>'
      +   '</div>'
      +   (url ? '<div class="card-actions">'
      +     '<a class="btn-solid" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Ouvrir ' + ICO.out + '</a>'
      +     '<button type="button" class="btn-ghost" data-copy="' + esc(url) + '">Copier le lien</button>'
      +   '</div>' : '')
      + '</div></article>';
  }

  function pageCatalog(el, kind) {
    const items = state.catalog.filter(function (c) { return c.kind === kind; });
    const isApps = kind === 'app';
    el.innerHTML =
      '<div class="page-head"><span class="kicker">' + (isApps ? 'Prêt à montrer' : 'Le cœur de notre offre') + '</span>'
      + '<h1>' + (isApps ? 'Apps développées par Vadilion Digital' : 'Services sur mesure') + '</h1>'
      + '<p>' + (isApps
          ? 'Des apps déjà en ligne, à présenter aux prospects pendant le rendez-vous. Elles montrent ce qu\'on sait faire : le client peut en acheter une telle quelle, ou nous demander une solution adaptée à son activité.'
          : 'Ce qu\'on vend en priorité : une solution construite pour le besoin du client. Les prix sont indicatifs (« à partir de ») ; le devis final dépend du projet.') + '</p></div>'
      + (items.length ? '<div class="grid three">' + items.map(catalogCard).join('') + '</div>'
                      : '<div class="panel empty">Aucune fiche pour le moment.</div>')
      + (isAdmin() ? '<p style="margin-top:16px"><a class="btn-ghost" href="#/admin/catalogue">Gérer le catalogue</a></p>' : '');
    el.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        const u = b.getAttribute('data-copy');
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject())
          .then(function () { toast('Lien copié'); }, function () { toast(u); });
      });
    });
  }

  function salesTable(rows, withCommercial, withActions) {
    if (!rows.length) return '<div class="panel empty">Aucune vente enregistrée pour le moment.</div>';
    return '<div class="table-wrap"><table><thead><tr>'
      + '<th>Date</th>' + (withCommercial ? '<th>Commercial</th>' : '') + '<th>Vendu</th><th>Client</th>'
      + '<th class="num">Montant HTVA</th><th class="num">Commission</th><th>Statut</th>' + (withActions ? '<th></th>' : '')
      + '</tr></thead><tbody>'
      + rows.map(function (s) {
          const p = profileById(s.commercial_id);
          return '<tr>'
            + '<td>' + fmtDate(s.sold_at) + '</td>'
            + (withCommercial ? '<td>' + esc(p ? fullName(p) : (s.commercial_name || 'Compte supprimé')) + '</td>' : '')
            + '<td>' + esc(s.label) + '<span class="sub">' + (s.kind === 'app' ? 'App' : 'Service') + '</span></td>'
            + '<td>' + esc(s.client || '—') + '</td>'
            + '<td class="num">' + money(s.amount) + '</td>'
            + '<td class="num">' + money(commissionOf(s)) + '<span class="sub">' + pct(s.commission_pct) + '</span></td>'
            + '<td>' + (withActions ? '<button type="button" class="badge-btn" data-toggle="' + esc(s.id) + '" title="Changer le statut">' + statusBadge(s) + '</button>' : statusBadge(s)) + '</td>'
            + (withActions ? '<td class="actions"><button type="button" class="btn-ghost btn-sm" data-edit-sale="' + esc(s.id) + '">Modifier</button><button type="button" class="btn-danger btn-sm" data-del-sale="' + esc(s.id) + '">Supprimer</button></td>' : '')
            + '</tr>';
        }).join('')
      + '</tbody></table></div>';
  }

  function pageVentes(el) {
    const st = stats(state.sales);
    const byItem = {};
    state.sales.forEach(function (s) {
      const k = s.label; byItem[k] = byItem[k] || { label: k, kind: s.kind, count: 0, total: 0, commission: 0 };
      byItem[k].count++; byItem[k].total += Number(s.amount); byItem[k].commission += commissionOf(s);
    });
    const items = Object.keys(byItem).map(function (k) { return byItem[k]; }).sort(function (a, b) { return b.total - a.total; });
    el.innerHTML =
      '<div class="page-head"><span class="kicker">Mes ventes</span><h1>Ce que tu as vendu</h1>'
      + '<p>Les ventes sont enregistrées par Vadilion Digital à la signature. La commission est calculée sur le montant HTVA.</p></div>'
      + statTiles(st, 'me')
      + '<section class="section"><h2>Par type</h2><div class="stats">'
      +   '<div class="stat"><span>Services sur mesure</span><b>' + money(st.service.total) + '</b><small>' + st.service.count + ' vente(s) · ' + money(st.service.commission) + ' de commission</small></div>'
      +   '<div class="stat"><span>Apps</span><b>' + money(st.app.total) + '</b><small>' + st.app.count + ' vente(s) · ' + money(st.app.commission) + ' de commission</small></div>'
      + '</div></section>'
      + (items.length ? '<section class="section"><h2>Par produit</h2><div class="table-wrap"><table><thead><tr><th>Produit</th><th class="num">Ventes</th><th class="num">Total</th><th class="num">Commission</th></tr></thead><tbody>'
          + items.map(function (i) { return '<tr><td>' + esc(i.label) + '<span class="sub">' + (i.kind === 'app' ? 'App' : 'Service') + '</span></td><td class="num">' + i.count + '</td><td class="num">' + money(i.total) + '</td><td class="num">' + money(i.commission) + '</td></tr>'; }).join('')
          + '</tbody></table></div></section>' : '')
      + '<section class="section"><h2>Historique</h2>' + salesTable(state.sales, false, false) + '</section>';
  }

  function pageProfil(el) {
    const me = state.me;
    el.innerHTML =
      '<div class="page-head"><span class="kicker">Profil</span><h1>' + esc(fullName(me)) + '</h1>'
      + '<p>Tes coordonnées, visibles par Vadilion Digital et les autres membres de l\'équipe. L\'IBAN et le n° de TVA servent au versement des commissions.</p></div>'
      + '<form class="panel" id="profile-form" style="max-width:640px" novalidate>'
      +   '<div class="field-row">' + field('login', 'Identifiant', me.login, { readonly: true }) + '<label class="field"><span>Rôle</span><input value="' + (me.role === 'admin' ? 'Administrateur' : 'Commercial') + '" readonly /></label></div>'
      +   '<div class="field-row">' + field('first_name', 'Prénom', me.first_name) + field('last_name', 'Nom', me.last_name) + '</div>'
      +   '<div class="field-row">' + field('email', 'E-mail', me.email, { type: 'email', autocomplete: 'email' }) + field('phone', 'Téléphone', me.phone, { type: 'tel', autocomplete: 'tel' }) + '</div>'
      +   field('address', 'Adresse', me.address, { autocomplete: 'street-address' })
      +   '<div class="field-row">' + field('vat_number', 'N° TVA / entreprise', me.vat_number) + field('iban', 'IBAN', me.iban) + '</div>'
      +   '<p class="form-error" hidden></p>'
      +   '<div class="form-actions"><button type="submit" class="btn-solid">Enregistrer</button></div>'
      + '</form>'
      + '<p style="margin-top:14px;font-size:12.5px;color:var(--muted-2)">Pour changer de mot de passe, demande à l\'administrateur dans les messages.</p>';
    const form = document.getElementById('profile-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const err = form.querySelector('.form-error'), btn = form.querySelector('[type=submit]');
      const data = {};
      ['first_name', 'last_name', 'email', 'phone', 'address', 'vat_number', 'iban'].forEach(function (k) { data[k] = form[k].value.trim(); });
      btn.disabled = true; err.hidden = true;
      try {
        state.me = await api.updateMyProfile(data);
        const i = state.profiles.findIndex(function (p) { return p.id === state.me.id; });
        if (i > -1) state.profiles[i] = state.me;
        document.querySelector('.who-name').textContent = fullName(state.me);
        toast('Profil enregistré');
      } catch (ex) { err.textContent = ex.message; err.hidden = false; }
      btn.disabled = false;
    });
  }

  /* ------------------------------------------------------------
     MESSAGES
     ------------------------------------------------------------ */
  function channelTitle(ch) {
    if (ch === 'general') return { title: 'Général', sub: 'Toute l\'équipe', people: [] };
    const ids = ch.replace(/^dm:/, '').split(':');
    const others = ids.filter(function (id) { return id !== state.me.id; });
    if (others.length === 1 && ids.indexOf(state.me.id) > -1) {
      const p = profileById(others[0]);
      return { title: fullName(p), sub: 'Conversation privée', people: [p] };
    }
    const a = profileById(ids[0]), b = profileById(ids[1]);
    return { title: fullName(a) + ' ↔ ' + fullName(b), sub: 'Entre commerciaux · lecture seule', people: [a, b] };
  }

  function pageMessages(el) {
    const me = state.me;
    const others = state.profiles.filter(function (p) { return p.id !== me.id && p.active; });
    const between = isAdmin() ? Object.keys(state.channels).filter(function (c) { return c !== 'general' && c.indexOf(me.id) === -1; }) : [];

    function chanBtn(ch, avatarHtml, title) {
      const last = state.channels[ch];
      const preview = last ? (last.sender_id === me.id ? 'Toi : ' : '') + last.body : 'Aucun message';
      return '<button type="button" class="chan' + (state.channel === ch ? ' is-on' : '') + '" data-chan="' + esc(ch) + '">'
        + avatarHtml
        + '<span class="chan-txt"><b>' + esc(title) + '</b><span>' + esc(preview) + '</span></span>'
        + (isUnread(ch) ? '<span class="unread" aria-label="Non lu"></span>' : '')
        + '</button>';
    }

    el.innerHTML =
      '<div class="page-head"><span class="kicker">Messages</span><h1>Discussions</h1>'
      + (isAdmin() ? '<p>En tant qu\'administrateur, tu vois aussi les échanges privés entre commerciaux.</p>' : '<p>Avec l\'équipe et avec Vadilion Digital.</p>')
      + '</div>'
      + '<div class="chat" id="chat">'
      +   '<div class="chat-list">'
      +     '<h4>Équipe</h4>' + chanBtn('general', '<span class="avatar sm ghost">' + ICO.hash + '</span>', 'Général')
      +     '<h4>Messages privés</h4>'
      +     (others.length ? others.map(function (p) {
              return chanBtn(api.dmChannel(me.id, p.id), '<span class="avatar sm">' + esc(initials(p)) + '</span>', fullName(p) + (p.role === 'admin' ? ' · Admin' : ''));
            }).join('') : '<p class="empty">Personne d\'autre pour le moment.</p>')
      +     (between.length ? '<h4>Entre commerciaux</h4>' + between.map(function (c) {
              const t = channelTitle(c);
              return chanBtn(c, '<span class="avatar sm ghost">' + esc(initials(t.people[0])) + '</span>', t.title);
            }).join('') : '')
      +   '</div>'
      +   '<div class="thread" id="thread"></div>'
      + '</div>';

    const chat = document.getElementById('chat');
    chat.querySelectorAll('[data-chan]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.channel = b.getAttribute('data-chan');
        chat.querySelectorAll('.chan').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        chat.classList.add('show-thread');
        openThread();
      });
    });
    openThread();
  }

  async function openThread() {
    const box = document.getElementById('thread'); if (!box) return;
    const ch = state.channel, t = channelTitle(ch);
    const canWrite = isMine(ch);
    box.innerHTML =
      '<div class="thread-head"><button type="button" class="icon-btn back-btn" id="thread-back" aria-label="Retour">' + ICO.back + '</button>'
      + '<div><b>' + esc(t.title) + '</b><span>' + esc(t.sub) + '</span></div></div>'
      + '<div class="thread-msgs" id="msgs"><div class="loading">Chargement…</div></div>'
      + (canWrite
          ? '<form class="composer" id="composer"><textarea name="body" rows="1" placeholder="Écrire un message…" maxlength="4000" aria-label="Message"></textarea><button type="submit" class="btn-solid" aria-label="Envoyer">' + ICO.send + '</button></form>'
          : '<div class="thread-note">Lecture seule : conversation privée entre deux commerciaux.</div>');

    document.getElementById('thread-back').addEventListener('click', function () {
      document.getElementById('chat').classList.remove('show-thread');
    });

    try {
      const msgs = await api.listMessages(ch);
      if (state.channel !== ch) return;
      const list = document.getElementById('msgs');
      list.innerHTML = msgs.length ? '' : '<p class="empty">Aucun message. Lance la conversation.</p>';
      msgs.forEach(appendMessage);
      markSeen(ch); refreshUnread();
    } catch (ex) { document.getElementById('msgs').innerHTML = '<p class="empty">' + esc(ex.message) + '</p>'; }

    const form = document.getElementById('composer');
    if (form) {
      const ta = form.body;
      ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; });
      ta.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 900px)').matches) { e.preventDefault(); form.requestSubmit(); }
      });
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const body = ta.value.trim(); if (!body) return;
        const btn = form.querySelector('button'); btn.disabled = true;
        try {
          const m = await api.sendMessage(ch, body);
          ta.value = ''; ta.style.height = 'auto';
          onMessage(m);
        } catch (ex) { toast(ex.message, true); }
        btn.disabled = false; ta.focus();
      });
    }
  }

  function appendMessage(m) {
    const list = document.getElementById('msgs'); if (!list) return;
    if (list.querySelector('[data-mid="' + m.id + '"]')) return; // déjà affiché
    const empty = list.querySelector('.empty'); if (empty) empty.remove();
    const mine = m.sender_id === state.me.id;
    const p = profileById(m.sender_id);
    const div = document.createElement('div');
    div.className = 'msg' + (mine ? ' mine' : '');
    div.setAttribute('data-mid', m.id);
    div.innerHTML = '<div class="msg-meta">' + (mine ? 'Toi' : esc(p ? fullName(p) : (m.sender_name || 'Compte supprimé'))) + ' · ' + esc(fmtTime(m.created_at)) + '</div>'
      + '<div class="msg-body">' + esc(m.body) + '</div>';
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    list.appendChild(div);
    if (atBottom || mine) list.scrollTop = list.scrollHeight;
  }

  /* Nouveau message (envoyé ou reçu en temps réel) */
  function onMessage(m) {
    const prev = state.channels[m.channel];
    if (!prev || new Date(m.created_at) >= new Date(prev.created_at)) state.channels[m.channel] = m;
    if (currentRoute() === 'messages') {
      if (m.channel === state.channel) { appendMessage(m); markSeen(m.channel); }
      // met à jour l'aperçu dans la liste
      const btn = document.querySelector('[data-chan="' + (window.CSS && CSS.escape ? CSS.escape(m.channel) : m.channel) + '"]');
      if (btn) {
        const span = btn.querySelector('.chan-txt span');
        if (span) span.textContent = (m.sender_id === state.me.id ? 'Toi : ' : '') + m.body;
        const dot = btn.querySelector('.unread');
        if (isUnread(m.channel) && !dot) btn.insertAdjacentHTML('beforeend', '<span class="unread" aria-label="Non lu"></span>');
      } else if (isAdmin() || isMine(m.channel)) {
        renderPage(); // nouveau canal : on reconstruit la liste
        return;
      }
    } else if (m.sender_id !== state.me.id && isMine(m.channel)) {
      toast('Nouveau message de ' + (m.sender_name || 'l\'équipe'));
    }
    refreshUnread();
  }

  function refreshUnread() {
    const a = document.querySelector('#tabs a[href="#/messages"]'); if (!a) return;
    const has = anyUnread(), dot = a.querySelector('.dot');
    if (has && !dot) a.insertAdjacentHTML('beforeend', '<span class="dot" aria-label="Nouveaux messages"></span>');
    if (!has && dot) dot.remove();
  }

  function startRealtime() {
    stopRealtime();
    state.unsubscribe = api.subscribeMessages(onMessage);
  }
  function stopRealtime() { if (state.unsubscribe) { state.unsubscribe(); state.unsubscribe = null; } }

  /* ------------------------------------------------------------
     ADMIN — COMMERCIAUX
     ------------------------------------------------------------ */
  function pageAdminCommerciaux(el) {
    const people = state.profiles.slice().sort(function (a, b) {
      return (b.role === 'admin') - (a.role === 'admin') || (b.active - a.active) || fullName(a).localeCompare(fullName(b));
    });
    el.innerHTML =
      '<div class="page-head page-head-row"><div><span class="kicker">Administration</span><h1>Commerciaux</h1>'
      + '<p>Crée les comptes, transmets l\'identifiant et le mot de passe au commercial, désactive ou supprime un accès.</p></div>'
      + '<button type="button" class="btn-solid" id="new-user">' + ICO.plus + 'Nouveau compte</button></div>'
      + '<div class="people">' + people.map(function (p) {
          const st = stats(state.sales.filter(function (s) { return s.commercial_id === p.id; }));
          return '<div class="person">'
            + '<span class="avatar' + (p.active ? '' : ' ghost') + '">' + esc(initials(p)) + '</span>'
            + '<div class="person-main"><b>' + esc(fullName(p)) + ' '
            +   (p.role === 'admin' ? '<span class="badge">Admin</span> ' : '')
            +   (p.active ? '' : '<span class="badge danger">Désactivé</span>') + '</b>'
            +   '<span>' + esc(p.login) + (p.email ? ' · ' + esc(p.email) : '') + (p.phone ? ' · ' + esc(p.phone) : '') + '</span></div>'
            + (p.role !== 'admin' ? '<div class="person-figs"><div>Vendu<b>' + money(st.total) + '</b></div><div>Commission<b>' + money(st.commission) + '</b></div><div>À verser<b>' + money(st.due) + '</b></div></div>' : '')
            + '<div class="person-actions">'
            +   '<button type="button" class="btn-ghost btn-sm" data-u-edit="' + esc(p.id) + '">Modifier</button>'
            +   '<button type="button" class="btn-ghost btn-sm" data-u-pw="' + esc(p.id) + '">Mot de passe</button>'
            +   (p.id !== state.me.id ? '<button type="button" class="btn-ghost btn-sm" data-u-toggle="' + esc(p.id) + '">' + (p.active ? 'Désactiver' : 'Réactiver') + '</button>'
            +     '<button type="button" class="btn-danger btn-sm" data-u-del="' + esc(p.id) + '">Supprimer</button>' : '')
            + '</div></div>';
        }).join('') + '</div>';

    document.getElementById('new-user').addEventListener('click', function () {
      const pw = randomPassword();
      modal({
        title: 'Nouveau compte',
        intro: 'Le commercial se connectera sur vadiliondigital.be/commercial avec cet identifiant et ce mot de passe.',
        body: '<div class="field-row">' + field('first_name', 'Prénom', '') + field('last_name', 'Nom', '') + '</div>'
          + '<div class="field-row">' + field('login', 'Identifiant', '', { placeholder: 'ex. julie.martin', required: true }) + field('password', 'Mot de passe', pw, { required: true }) + '</div>'
          + '<div class="field-row">' + field('email', 'E-mail', '', { type: 'email' }) + field('phone', 'Téléphone', '', { type: 'tel' }) + '</div>'
          + select('role', 'Rôle', [{ value: 'commercial', label: 'Commercial' }, { value: 'admin', label: 'Administrateur' }], 'commercial'),
        submit: 'Créer le compte',
        onOpen: function (form) {
          function suggest() {
            if (form.login.dataset.touched) return;
            const s = (form.first_name.value + '.' + form.last_name.value).toLowerCase()
              .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]+/g, '').replace(/^\.+|\.+$/g, '');
            form.login.value = s;
          }
          form.first_name.addEventListener('input', suggest);
          form.last_name.addEventListener('input', suggest);
          form.login.addEventListener('input', function () { form.login.dataset.touched = '1'; });
        },
        onSubmit: async function (d) {
          if (!/^[a-z0-9._-]{3,40}$/i.test(d.login)) throw new Error('Identifiant : 3 à 40 caractères (lettres, chiffres, point, tiret).');
          if ((d.password || '').length < 8) throw new Error('Mot de passe : 8 caractères minimum.');
          await api.adminCreateUser(d);
          await reload(['profiles']);
          renderPage();
          modal({
            title: 'Compte créé',
            intro: 'À transmettre à ' + esc(d.first_name || d.login) + ' (le mot de passe ne sera plus affiché) :',
            body: '<div class="panel" style="font-size:14px;line-height:1.9">Adresse : <b>vadiliondigital.be/commercial</b><br>Identifiant : <b>' + esc(d.login.toLowerCase()) + '</b><br>Mot de passe : <b>' + esc(d.password) + '</b></div>'
              + '<div class="form-actions"><button type="button" class="btn-solid" id="copy-creds">Copier</button></div>',
            onOpen: function (form) {
              form.querySelector('#copy-creds').addEventListener('click', function () {
                const txt = 'Espace commercial Vadilion Digital\nAdresse : https://vadiliondigital.be/commercial\nIdentifiant : ' + d.login.toLowerCase() + '\nMot de passe : ' + d.password;
                if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Copié'); });
              });
            }
          });
        }
      });
    });

    el.querySelectorAll('[data-u-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = profileById(b.getAttribute('data-u-edit'));
        modal({
          title: 'Modifier ' + fullName(p),
          body: '<div class="field-row">' + field('first_name', 'Prénom', p.first_name) + field('last_name', 'Nom', p.last_name) + '</div>'
            + '<div class="field-row">' + field('email', 'E-mail', p.email, { type: 'email' }) + field('phone', 'Téléphone', p.phone, { type: 'tel' }) + '</div>'
            + field('address', 'Adresse', p.address)
            + '<div class="field-row">' + field('vat_number', 'N° TVA / entreprise', p.vat_number) + field('iban', 'IBAN', p.iban) + '</div>'
            + (p.id !== state.me.id ? select('role', 'Rôle', [{ value: 'commercial', label: 'Commercial' }, { value: 'admin', label: 'Administrateur' }], p.role) : ''),
          onSubmit: async function (d) {
            await api.adminUpdateProfile(p.id, d);
            await reload(['profiles']); renderPage(); toast('Profil enregistré');
          }
        });
      });
    });
    el.querySelectorAll('[data-u-pw]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = profileById(b.getAttribute('data-u-pw'));
        modal({
          title: 'Nouveau mot de passe',
          intro: 'Pour ' + esc(fullName(p)) + ' (' + esc(p.login) + '). Transmets-le ensuite au commercial.',
          body: field('password', 'Mot de passe', randomPassword(), { required: true }),
          submit: 'Changer le mot de passe',
          onSubmit: async function (d) {
            if ((d.password || '').length < 8) throw new Error('Mot de passe : 8 caractères minimum.');
            await api.adminSetPassword(p.id, d.password);
            toast('Mot de passe changé : ' + d.password);
          }
        });
      });
    });
    el.querySelectorAll('[data-u-toggle]').forEach(function (b) {
      b.addEventListener('click', async function () {
        const p = profileById(b.getAttribute('data-u-toggle'));
        try {
          await api.adminUpdateProfile(p.id, { active: !p.active });
          await reload(['profiles']); renderPage();
          toast(p.active ? 'Accès désactivé' : 'Accès réactivé');
        } catch (ex) { toast(ex.message, true); }
      });
    });
    el.querySelectorAll('[data-u-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = profileById(b.getAttribute('data-u-del'));
        confirmBox('Supprimer ' + fullName(p) + ' ?',
          'Le compte et l\'accès sont supprimés définitivement. Ses ventes restent dans l\'historique. Pour suspendre l\'accès sans rien perdre, utilise plutôt « Désactiver ».',
          'Supprimer définitivement',
          async function () { await api.adminDeleteUser(p.id); await reload(['profiles', 'sales']); renderPage(); toast('Compte supprimé'); });
      });
    });
  }

  /* ------------------------------------------------------------
     ADMIN — VENTES
     ------------------------------------------------------------ */
  function saleForm(s) {
    s = s || {};
    const commercials = state.profiles.filter(function (p) { return p.role === 'commercial' && (p.active || p.id === s.commercial_id); });
    const apps = state.catalog.filter(function (c) { return c.kind === 'app'; });
    const services = state.catalog.filter(function (c) { return c.kind === 'service'; });
    const itemOpts = [{ value: '', label: 'Autre (saisie libre)' }];
    if (services.length) itemOpts.push({ group: 'Services', items: services.map(function (c) { return { value: c.id, label: c.name }; }) });
    if (apps.length) itemOpts.push({ group: 'Apps', items: apps.map(function (c) { return { value: c.id, label: c.name }; }) });
    return {
      body: select('commercial_id', 'Commercial', commercials.map(function (p) { return { value: p.id, label: fullName(p) }; }), s.commercial_id)
        + select('item_id', 'Produit vendu', itemOpts, s.item_id || '')
        + '<div class="field-row">' + field('label', 'Libellé', s.label || '', { required: true }) + select('kind', 'Type', [{ value: 'service', label: 'Service sur mesure' }, { value: 'app', label: 'App' }], s.kind || 'service') + '</div>'
        + field('client', 'Client', s.client || '', { placeholder: 'Nom de l\'entreprise' })
        + '<div class="field-row">' + field('amount', 'Montant HTVA (€)', s.amount != null ? s.amount : '', { inputmode: 'decimal', required: true }) + field('commission_pct', 'Commission (%)', s.commission_pct != null ? s.commission_pct : '', { inputmode: 'decimal', required: true }) + '</div>'
        + '<div class="field-row">' + field('sold_at', 'Date de signature', s.sold_at || new Date().toISOString().slice(0, 10), { type: 'date' })
        + select('status', 'Statut', [{ value: 'signee', label: 'Signée (commission à verser)' }, { value: 'commission_payee', label: 'Commission versée' }], s.status || 'signee') + '</div>',
      onOpen: function (form) {
        form.item_id.addEventListener('change', function () {
          const c = state.catalog.filter(function (x) { return x.id === form.item_id.value; })[0];
          if (!c) return;
          form.label.value = c.name; form.kind.value = c.kind;
          if (c.price != null) form.amount.value = c.price;
          if (c.commission_pct != null) form.commission_pct.value = c.commission_pct;
        });
      },
      toRow: function (d) {
        const amount = num(d.amount), p = num(d.commission_pct);
        if (!d.commercial_id) throw new Error('Choisis un commercial.');
        if (!d.label) throw new Error('Indique ce qui a été vendu.');
        if (amount == null || amount < 0) throw new Error('Montant invalide.');
        if (p == null || p < 0 || p > 100) throw new Error('Commission : entre 0 et 100 %.');
        const who = profileById(d.commercial_id);
        return { id: s.id, commercial_id: d.commercial_id, commercial_name: fullName(who), item_id: d.item_id || null,
                 kind: d.kind, label: d.label, client: d.client, amount: amount, commission_pct: p,
                 sold_at: d.sold_at || new Date().toISOString().slice(0, 10), status: d.status };
      }
    };
  }

  function pageAdminVentes(el) {
    const rows = state.salesFilter ? state.sales.filter(function (s) { return s.commercial_id === state.salesFilter; }) : state.sales;
    const commercials = state.profiles.filter(function (p) { return p.role === 'commercial'; });
    el.innerHTML =
      '<div class="page-head page-head-row"><div><span class="kicker">Administration</span><h1>Ventes</h1>'
      + '<p>Chaque vente saisie ici apparaît dans l\'espace du commercial, avec sa commission.</p></div>'
      + '<button type="button" class="btn-solid" id="new-sale">' + ICO.plus + 'Nouvelle vente</button></div>'
      + statTiles(stats(rows), 'all')
      + '<section class="section"><div class="page-head-row" style="margin-bottom:12px"><h2 style="font-size:17px">Historique</h2>'
      +   '<label class="field" style="margin:0;min-width:220px"><select id="sales-filter"><option value="">Tous les commerciaux</option>'
      +     commercials.map(function (p) { return '<option value="' + esc(p.id) + '"' + (state.salesFilter === p.id ? ' selected' : '') + '>' + esc(fullName(p)) + '</option>'; }).join('')
      +   '</select></label></div>'
      +   salesTable(rows, true, true)
      + '</section>';

    document.getElementById('sales-filter').addEventListener('change', function (e) { state.salesFilter = e.target.value; renderPage(); });
    document.getElementById('new-sale').addEventListener('click', function () {
      if (!commercials.some(function (p) { return p.active; })) { toast('Crée d\'abord un compte commercial.', true); return; }
      const f = saleForm({ commercial_id: state.salesFilter || undefined });
      modal({ title: 'Nouvelle vente', body: f.body, onOpen: f.onOpen, submit: 'Enregistrer la vente',
        onSubmit: async function (d) { await api.saveSale(f.toRow(d)); await reload(['sales']); renderPage(); toast('Vente enregistrée'); } });
    });
    el.querySelectorAll('[data-edit-sale]').forEach(function (b) {
      b.addEventListener('click', function () {
        const s = state.sales.filter(function (x) { return x.id === b.getAttribute('data-edit-sale'); })[0];
        const f = saleForm(s);
        modal({ title: 'Modifier la vente', body: f.body, onOpen: f.onOpen,
          onSubmit: async function (d) { await api.saveSale(f.toRow(d)); await reload(['sales']); renderPage(); toast('Vente modifiée'); } });
      });
    });
    el.querySelectorAll('[data-del-sale]').forEach(function (b) {
      b.addEventListener('click', function () {
        confirmBox('Supprimer cette vente ?', 'Elle disparaît aussi de l\'espace du commercial.', 'Supprimer',
          async function () { await api.deleteSale(b.getAttribute('data-del-sale')); await reload(['sales']); renderPage(); });
      });
    });
    el.querySelectorAll('[data-toggle]').forEach(function (b) {
      b.addEventListener('click', async function () {
        const s = state.sales.filter(function (x) { return x.id === b.getAttribute('data-toggle'); })[0];
        const row = Object.assign({}, s, { status: s.status === 'commission_payee' ? 'signee' : 'commission_payee' });
        try { await api.saveSale(row); await reload(['sales']); renderPage(); } catch (ex) { toast(ex.message, true); }
      });
    });
  }

  /* ------------------------------------------------------------
     ADMIN — CATALOGUE
     ------------------------------------------------------------ */
  function catalogForm(c) {
    c = c || { kind: 'service', published: true, sort: 100 };
    return '<div class="field-row">' + select('kind', 'Type', [{ value: 'service', label: 'Service sur mesure' }, { value: 'app', label: 'App publiée' }], c.kind)
      + field('name', 'Nom', c.name || '', { required: true }) + '</div>'
      + field('tagline', 'Accroche', c.tagline || '')
      + area('description', 'Description', c.description || '', 4)
      + field('url', 'Lien (démo ou site)', c.url || '', { type: 'url', placeholder: 'https://…' })
      + '<div class="field-row">' + field('price', 'Prix de vente HTVA (€)', c.price != null ? c.price : '', { inputmode: 'decimal', placeholder: 'vide = sur devis' })
      + field('price_note', 'Précision sur le prix', c.price_note || '', { placeholder: 'à partir de, / mois…' }) + '</div>'
      + '<div class="field-row">' + field('commission_pct', 'Commission du commercial (%)', c.commission_pct != null ? c.commission_pct : '', { inputmode: 'decimal' })
      + field('sort', 'Ordre d\'affichage', c.sort != null ? c.sort : 100, { inputmode: 'numeric' }) + '</div>'
      + '<label class="check"><input type="checkbox" name="published"' + (c.published ? ' checked' : '') + '> Visible par les commerciaux</label>';
  }
  function catalogRow(c, d) {
    if (!d.name) throw new Error('Le nom est requis.');
    if (d.url && !safeUrl(d.url)) throw new Error('Le lien doit commencer par https://');
    const price = num(d.price), p = num(d.commission_pct);
    if (d.price && price == null) throw new Error('Prix invalide.');
    if (d.commission_pct && (p == null || p < 0 || p > 100)) throw new Error('Commission : entre 0 et 100 %.');
    return { id: c && c.id, kind: d.kind, name: d.name, tagline: d.tagline, description: d.description, url: d.url,
             price: price, price_note: d.price_note, commission_pct: p, sort: num(d.sort) || 100, published: !!d.published };
  }

  function pageAdminCatalogue(el) {
    function rows(kind) {
      const items = state.catalog.filter(function (c) { return c.kind === kind; });
      if (!items.length) return '<div class="panel empty">Aucune fiche.</div>';
      return '<div class="table-wrap"><table><thead><tr><th>Nom</th><th class="num">Prix HTVA</th><th class="num">Commission</th><th>Visibilité</th><th></th></tr></thead><tbody>'
        + items.map(function (c) {
            return '<tr><td><b>' + esc(c.name) + '</b><span class="sub">' + esc(c.tagline || '') + '</span></td>'
              + '<td class="num">' + (c.price != null ? money(c.price) : 'Sur devis') + '<span class="sub">' + esc(c.price_note || '') + '</span></td>'
              + '<td class="num">' + pct(c.commission_pct) + '</td>'
              + '<td>' + (c.published ? '<span class="badge ok">Visible</span>' : '<span class="badge muted">Masquée</span>') + '</td>'
              + '<td class="actions"><button type="button" class="btn-ghost btn-sm" data-c-edit="' + esc(c.id) + '">Modifier</button><button type="button" class="btn-danger btn-sm" data-c-del="' + esc(c.id) + '">Supprimer</button></td></tr>';
          }).join('') + '</tbody></table></div>';
    }
    const missing = state.catalog.filter(function (c) { return c.published && c.commission_pct == null; }).length;
    el.innerHTML =
      '<div class="page-head page-head-row"><div><span class="kicker">Administration</span><h1>Catalogue</h1>'
      + '<p>Prix de vente et commissions affichés aux commerciaux. Un prix vide s\'affiche « Sur devis ».</p></div>'
      + '<button type="button" class="btn-solid" id="new-item">' + ICO.plus + 'Nouvelle fiche</button></div>'
      + (missing ? '<div class="panel" style="border-color:var(--gold-edge);color:var(--muted-1);font-size:13px">' + missing + ' fiche(s) visible(s) sans commission renseignée.</div>' : '')
      + '<section class="section"><h2>Services sur mesure</h2>' + rows('service') + '</section>'
      + '<section class="section"><h2>Apps publiées</h2>' + rows('app') + '</section>';

    document.getElementById('new-item').addEventListener('click', function () {
      modal({ title: 'Nouvelle fiche', body: catalogForm(),
        onSubmit: async function (d) { await api.saveCatalogItem(catalogRow(null, d)); await reload(['catalog']); renderPage(); toast('Fiche ajoutée'); } });
    });
    el.querySelectorAll('[data-c-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        const c = state.catalog.filter(function (x) { return x.id === b.getAttribute('data-c-edit'); })[0];
        modal({ title: 'Modifier ' + c.name, body: catalogForm(c),
          onSubmit: async function (d) { await api.saveCatalogItem(catalogRow(c, d)); await reload(['catalog']); renderPage(); toast('Fiche enregistrée'); } });
      });
    });
    el.querySelectorAll('[data-c-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const c = state.catalog.filter(function (x) { return x.id === b.getAttribute('data-c-del'); })[0];
        confirmBox('Supprimer ' + c.name + ' ?', 'Pour la retirer temporairement, décoche plutôt « Visible par les commerciaux ». Les ventes déjà enregistrées sont conservées.', 'Supprimer',
          async function () { await api.deleteCatalogItem(c.id); await reload(['catalog']); renderPage(); });
      });
    });
  }

  /* ============================================================
     ROUTAGE & DÉMARRAGE
     ============================================================ */
  const PAGES = {
    'accueil': pageAccueil,
    'apps': function (el) { pageCatalog(el, 'app'); },
    'services': function (el) { pageCatalog(el, 'service'); },
    'ventes': pageVentes,
    'messages': pageMessages,
    'profil': pageProfil,
    'admin/commerciaux': pageAdminCommerciaux,
    'admin/ventes': pageAdminVentes,
    'admin/catalogue': pageAdminCatalogue
  };

  function renderPage() {
    const el = document.getElementById('page');
    if (!el || !state.me) return;
    const r = currentRoute();
    renderTabs();
    try { PAGES[r](el); }
    catch (ex) { console.error(ex); el.innerHTML = '<div class="panel empty">Erreur d\'affichage : ' + esc(ex.message) + '</div>'; }
  }

  async function reload(what) {
    const jobs = [];
    if (what.indexOf('profiles') > -1) jobs.push(api.listProfiles().then(function (r) { state.profiles = r; }));
    if (what.indexOf('catalog') > -1)  jobs.push(api.listCatalog().then(function (r) { state.catalog = r; }));
    if (what.indexOf('sales') > -1)    jobs.push(api.listSales().then(function (r) { state.sales = r; }));
    if (what.indexOf('channels') > -1) jobs.push(api.listChannels().then(function (r) { state.channels = r; }));
    await Promise.all(jobs);
  }

  async function start() {
    renderShell();
    document.getElementById('page').innerHTML = '<div class="loading">Chargement…</div>';
    try {
      await reload(['profiles', 'catalog', 'sales', 'channels']);
    } catch (ex) {
      document.getElementById('page').innerHTML = '<div class="panel empty">' + esc(ex.message) + '</div>';
      return;
    }
    startRealtime();
    renderPage();
  }

  window.addEventListener('hashchange', function () {
    if (!state.me) return;
    renderPage();
    window.scrollTo(0, 0);
  });

  (async function boot() {
    if (!api) { renderNotConfigured(); return; }
    try {
      state.me = await api.init();
    } catch (ex) { renderLogin(ex.message); return; }
    if (state.me) await start(); else renderLogin();
  })();
})();
