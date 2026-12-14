'use strict';

/* ============================================================
   ESPACE COMMERCIAL — COUCHE DE DONNÉES
   ------------------------------------------------------------
   Deux implémentations, même interface :
     - SupabaseApi : la vraie (auth, base, temps réel)
     - DemoApi     : données fictives dans le navigateur, pour
                     prévisualiser l'espace sans backend.
   L'interface (toutes les méthodes sont async) :
     init, signIn, signOut, me
     listProfiles, updateMyProfile
     listCatalog, saveCatalogItem, deleteCatalogItem
     listSales, saveSale, deleteSale
     listMessages, sendMessage, subscribeMessages, listChannels
     adminCreateUser, adminSetPassword, adminDeleteUser, adminUpdateProfile
   ============================================================ */

(function () {
  const LOGIN_DOMAIN = '@commercial.vadiliondigital.be';

  function loginToEmail(login) {
    const l = String(login || '').trim().toLowerCase();
    return l.indexOf('@') > -1 ? l : l + LOGIN_DOMAIN;
  }

  function dmChannel(a, b) {
    return 'dm:' + (a < b ? a + ':' + b : b + ':' + a);
  }

  /* Messages d'erreur Supabase → français lisible */
  function humanError(err) {
    const m = (err && (err.message || err.error_description)) || String(err || '');
    if (/Invalid login credentials/i.test(m)) return 'Identifiant ou mot de passe incorrect.';
    if (/Email not confirmed/i.test(m))       return 'Compte non activé.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Connexion impossible. Vérifie ta connexion internet.';
    return m.replace(/^.*?ERROR:\s*/, '');
  }

  /* ============================================================
     SUPABASE
     ============================================================ */
  function SupabaseApi(url, key) {
    const sb = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'vd-commercial-auth' }
    });
    let profile = null;

    async function q(promise) {
      const { data, error } = await promise;
      if (error) throw new Error(humanError(error));
      return data;
    }

    async function loadProfile() {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) { profile = null; return null; }
      const { data, error } = await sb.from('profiles').select('*').eq('id', s.session.user.id).maybeSingle();
      if (error || !data || !data.active) {
        await sb.auth.signOut();
        profile = null;
        if (data && !data.active) throw new Error('Ce compte est désactivé.');
        return null;
      }
      profile = data;
      return profile;
    }

    return {
      mode: 'supabase',
      dmChannel: dmChannel,

      init: loadProfile,
      me: function () { return profile; },

      signIn: async function (login, password) {
        const { error } = await sb.auth.signInWithPassword({ email: loginToEmail(login), password: password });
        if (error) throw new Error(humanError(error));
        const p = await loadProfile();
        if (!p) throw new Error('Aucun profil associé à ce compte.');
        return p;
      },
      signOut: async function () { await sb.auth.signOut(); profile = null; },

      listProfiles: async function () {
        return q(sb.from('profiles').select('*').order('first_name'));
      },
      updateMyProfile: async function (fields) {
        const row = await q(sb.from('profiles').update(fields).eq('id', profile.id).select().single());
        profile = row;
        return row;
      },

      listCatalog: async function () {
        return q(sb.from('catalog_items').select('*').order('sort').order('name'));
      },
      saveCatalogItem: async function (item) {
        const row = Object.assign({}, item);
        if (!row.id) delete row.id;
        return q(sb.from('catalog_items').upsert(row).select().single());
      },
      deleteCatalogItem: async function (id) { return q(sb.from('catalog_items').delete().eq('id', id)); },

      listSales: async function () {
        return q(sb.from('sales').select('*').order('sold_at', { ascending: false }).order('created_at', { ascending: false }));
      },
      saveSale: async function (sale) {
        const row = Object.assign({}, sale);
        delete row.commission_amount;
        if (!row.id) delete row.id;
        return q(sb.from('sales').upsert(row).select().single());
      },
      deleteSale: async function (id) { return q(sb.from('sales').delete().eq('id', id)); },

      listMessages: async function (channel) {
        const rows = await q(sb.from('messages').select('*').eq('channel', channel)
          .order('created_at', { ascending: false }).limit(200));
        return rows.reverse();
      },
      sendMessage: async function (channel, body) {
        return q(sb.from('messages').insert({ channel: channel, body: body }).select().single());
      },
      /* Derniers messages de chaque canal visible (pour la liste des conversations) */
      listChannels: async function () {
        const rows = await q(sb.from('messages').select('channel, created_at, body, sender_name')
          .order('created_at', { ascending: false }).limit(1000));
        const seen = {};
        rows.forEach(function (r) { if (!seen[r.channel]) seen[r.channel] = r; });
        return seen;
      },
      subscribeMessages: function (cb) {
        const ch = sb.channel('vd-messages')
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, function (p) { cb(p.new); })
          .subscribe();
        return function () { sb.removeChannel(ch); };
      },

      adminCreateUser: async function (u) {
        return q(sb.rpc('admin_create_user', {
          p_login: u.login, p_password: u.password, p_first_name: u.first_name || '',
          p_last_name: u.last_name || '', p_role: u.role || 'commercial',
          p_email: u.email || '', p_phone: u.phone || ''
        }));
      },
      adminSetPassword: async function (id, pw) { return q(sb.rpc('admin_set_password', { p_user: id, p_password: pw })); },
      adminDeleteUser: async function (id) { return q(sb.rpc('admin_delete_user', { p_user: id })); },
      adminUpdateProfile: async function (id, fields) {
        return q(sb.from('profiles').update(fields).eq('id', id).select().single());
      }
    };
  }

  /* ============================================================
     DÉMO — données fictives, stockées dans ce navigateur
     ============================================================ */
  function DemoApi() {
    const KEY = 'vd-commercial-demo-v1';
    const listeners = [];
    let profile = null;

    function uid() {
      return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    }
    function today(offset) {
      const d = new Date(); d.setDate(d.getDate() + (offset || 0));
      return d.toISOString().slice(0, 10);
    }

    function seed() {
      const admin = uid(), julie = uid(), marc = uid();
      const P = function (id, login, role, fn, ln, email, phone) {
        return { id: id, login: login, role: role, active: true, first_name: fn, last_name: ln, email: email,
                 phone: phone, address: '', vat_number: '', iban: '', created_at: new Date().toISOString(), _pw: 'demo1234' };
      };
      const C = function (kind, name, tagline, description, url, price, note, pct, sort) {
        return { id: uid(), kind: kind, name: name, tagline: tagline, description: description, url: url,
                 price: price, price_note: note, commission_pct: pct, sort: sort, published: true };
      };
      const catalog = [
        C('app', 'AKTAM', 'La plateforme de coursiers en ville.', "Un colis à récupérer, un document à déposer ? Commandez un retrait et une livraison, de n'importe où à n'importe où dans votre ville : un coursier s'en charge.", 'https://aktam.eu', 4900, 'licence', 15, 10),
        C('app', 'Smart-In', "L'outil d'intelligence territoriale.", "Une adresse suffit pour analyser le quartier : qui y vit, qui y passe, qui y consomme, et quelle concurrence est déjà présente.", 'https://smartinapp.eu', 89, '/ mois', 20, 20),
        C('app', 'Prospection Tool', "L'outil des tournées commerciales.", "Les visites du jour sont classées dans l'ordre de la route, lancées dans Waze et suivies jusqu'à la relance. Le commercial retrouve sa progression sur tous ses appareils.", 'https://demo.vadiliondigital.be/af-prospection', 39, '/ mois / utilisateur', 20, 30),
        C('app', 'City by Night', "L'essentiel, livré la nuit.", "Quand tout est fermé, City by Night prend le relais : repas, pharmacie, courses et produits du quotidien livrés à domicile, de 18h à 8h du matin.", '', null, 'licence ou sur mesure', 15, 40),
        C('app', 'Wasabi', 'La commande directe pour restaurants.', "Les clients fidèles commandent en direct via Wasabi, et le restaurant économise l'essentiel des commissions des grandes plateformes.", 'https://platform-for-restaurants-omega.vercel.app/', 1900, 'installation', 15, 50),
        C('app', 'Dolce', 'La réservation directe pour hôtels.', "Les clients fidèles réservent en direct via Dolce, et l'hôtel économise l'essentiel des commissions des grandes plateformes.", '', 2900, 'installation', 15, 60),
        C('service', 'Applications & sites', 'Applications web et mobiles, espaces clients.', "Des applications pour l'équipe ou pour les clients de l'entreprise, conçues autour de son métier.", '', 8000, 'à partir de', 10, 110),
        C('service', 'Site vitrine', "La présence en ligne de l'entreprise.", "Un site clair, rapide et à l'image de l'entreprise, pensé pour être trouvé et contacté.", '', 1500, 'à partir de', 12, 120),
        C('service', 'Outils internes', 'Planning, suivi, gestion.', "Des outils métier adaptés aux process de l'entreprise, à la place des tableurs et des logiciels mal ajustés.", '', 5000, 'à partir de', 10, 130),
        C('service', 'Automatisation', 'Moins de tâches répétitives.', "Les saisies, relances et transferts de données faits automatiquement : moins d'erreurs, plus de temps.", '', 2500, 'à partir de', 12, 140),
        C('service', 'Programme de fidélité', 'Faire revenir les clients.', 'Carte, points, avantages : un programme sur mesure pour récompenser les clients réguliers.', '', 3000, 'à partir de', 12, 150),
        C('service', 'Tableaux de bord', 'Les chiffres en temps réel.', "Les données de l'entreprise centralisées, les indicateurs clés suivis en temps réel.", '', 2000, 'à partir de', 12, 160)
      ];
      const byName = function (n) { return catalog.filter(function (c) { return c.name === n; })[0]; };
      const S = function (who, name, whoName, itemName, client, amount, days, status) {
        const it = byName(itemName);
        return { id: uid(), commercial_id: who, commercial_name: whoName, item_id: it.id, kind: it.kind, label: it.name,
                 client: client, amount: amount, commission_pct: it.commission_pct, status: status, sold_at: today(-days),
                 created_at: new Date().toISOString() };
      };
      let n = 0;
      const M = function (channel, sender, name, body, minutesAgo) {
        return { id: ++n, channel: channel, sender_id: sender, sender_name: name, body: body,
                 created_at: new Date(Date.now() - minutesAgo * 60000).toISOString() };
      };
      return {
        profiles: [
          P(admin, 'admin', 'admin', 'Admin', 'Vadilion', 'contact@vadiliondigital.be', ''),
          P(julie, 'julie', 'commercial', 'Julie', 'Martin', 'julie.martin@example.com', '+32 470 00 00 01'),
          P(marc, 'marc', 'commercial', 'Marc', 'Dubois', 'marc.dubois@example.com', '+32 470 00 00 02')
        ],
        catalog: catalog,
        sales: [
          S(julie, 'Julie Martin', 'Julie Martin', 'Site vitrine', 'Boulangerie Lemaire', 1800, 3, 'signee'),
          S(julie, 'Julie Martin', 'Julie Martin', 'Wasabi', 'Restaurant Le Comptoir', 1900, 12, 'commission_payee'),
          S(julie, 'Julie Martin', 'Julie Martin', 'Automatisation', 'Fiduciaire Renard', 3200, 25, 'commission_payee'),
          S(marc, 'Marc Dubois', 'Marc Dubois', 'Outils internes', 'Transports Mertens', 6500, 6, 'signee'),
          S(marc, 'Marc Dubois', 'Marc Dubois', 'Dolce', 'Hôtel des Arts', 2900, 18, 'signee')
        ],
        messages: [
          M('general', admin, 'Admin Vadilion', "Bienvenue dans l'espace commercial ! Les prix du catalogue sont à jour.", 300),
          M('general', julie, 'Julie Martin', "Merci ! J'ai un rendez-vous demain avec une fiduciaire, je pars sur l'automatisation.", 240),
          M('general', marc, 'Marc Dubois', 'Bonne chance Julie 💪', 235),
          M(dmChannel(julie, marc), julie, 'Julie Martin', "Marc, tu as déjà présenté Smart-In à un commerce ? Des conseils ?", 120),
          M(dmChannel(julie, marc), marc, 'Marc Dubois', "Oui : tape directement l'adresse du client pendant le rendez-vous, l'effet est immédiat.", 110),
          M(dmChannel(admin, julie), admin, 'Admin Vadilion', 'Julie, bravo pour la vente Wasabi. Ta commission est versée.', 60)
        ]
      };
    }

    function load() {
      try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (_) {}
      const d = seed(); save(d); return d;
    }
    function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) {} }
    function clean(p) { const c = Object.assign({}, p); delete c._pw; return c; }
    function isAdmin() { return profile && profile.role === 'admin'; }
    function needAdmin() { if (!isAdmin()) throw new Error("Réservé à l'administrateur"); }
    function withCommission(s) {
      return Object.assign({}, s, { commission_amount: Math.round(s.amount * s.commission_pct) / 100 });
    }
    const wait = function () { return new Promise(function (r) { setTimeout(r, 120); }); };

    const db = load();
    let sessionId = null;
    try { sessionId = sessionStorage.getItem('vd-demo-session'); } catch (_) {}

    return {
      mode: 'demo',
      dmChannel: dmChannel,

      init: async function () {
        const p = db.profiles.filter(function (x) { return x.id === sessionId && x.active; })[0];
        profile = p ? clean(p) : null;
        return profile;
      },
      me: function () { return profile; },

      signIn: async function (login, password) {
        await wait();
        const l = String(login || '').trim().toLowerCase();
        const p = db.profiles.filter(function (x) { return x.login === l; })[0];
        if (!p || p._pw !== password) throw new Error('Identifiant ou mot de passe incorrect.');
        if (!p.active) throw new Error('Ce compte est désactivé.');
        sessionId = p.id;
        try { sessionStorage.setItem('vd-demo-session', p.id); } catch (_) {}
        profile = clean(p);
        return profile;
      },
      signOut: async function () {
        sessionId = null; profile = null;
        try { sessionStorage.removeItem('vd-demo-session'); } catch (_) {}
      },

      listProfiles: async function () {
        return db.profiles.map(clean).sort(function (a, b) { return a.first_name.localeCompare(b.first_name); });
      },
      updateMyProfile: async function (fields) {
        const p = db.profiles.filter(function (x) { return x.id === profile.id; })[0];
        ['first_name', 'last_name', 'email', 'phone', 'address', 'vat_number', 'iban'].forEach(function (k) {
          if (k in fields) p[k] = fields[k];
        });
        save(db); profile = clean(p); return profile;
      },

      listCatalog: async function () {
        return db.catalog.filter(function (c) { return isAdmin() || c.published; })
          .slice().sort(function (a, b) { return a.sort - b.sort || a.name.localeCompare(b.name); });
      },
      saveCatalogItem: async function (item) {
        needAdmin();
        if (item.id) {
          const c = db.catalog.filter(function (x) { return x.id === item.id; })[0];
          Object.assign(c, item);
        } else {
          db.catalog.push(Object.assign({ id: uid() }, item));
        }
        save(db);
      },
      deleteCatalogItem: async function (id) {
        needAdmin();
        db.catalog = db.catalog.filter(function (x) { return x.id !== id; });
        save(db);
      },

      listSales: async function () {
        return db.sales.filter(function (s) { return isAdmin() || s.commercial_id === profile.id; })
          .map(withCommission)
          .sort(function (a, b) { return b.sold_at.localeCompare(a.sold_at); });
      },
      saveSale: async function (sale) {
        needAdmin();
        const row = Object.assign({}, sale); delete row.commission_amount;
        if (row.id) {
          Object.assign(db.sales.filter(function (x) { return x.id === row.id; })[0], row);
        } else {
          db.sales.push(Object.assign({ id: uid(), created_at: new Date().toISOString() }, row));
        }
        save(db);
      },
      deleteSale: async function (id) {
        needAdmin();
        db.sales = db.sales.filter(function (x) { return x.id !== id; });
        save(db);
      },

      listMessages: async function (channel) {
        return db.messages.filter(function (m) { return m.channel === channel; });
      },
      sendMessage: async function (channel, body) {
        const m = {
          id: db.messages.reduce(function (a, x) { return Math.max(a, x.id); }, 0) + 1,
          channel: channel, sender_id: profile.id,
          sender_name: (profile.first_name + ' ' + profile.last_name).trim(),
          body: body, created_at: new Date().toISOString()
        };
        db.messages.push(m); save(db);
        listeners.forEach(function (cb) { cb(m); });
        return m;
      },
      listChannels: async function () {
        const seen = {};
        db.messages.slice().reverse().forEach(function (m) {
          const visible = m.channel === 'general' || isAdmin() || m.channel.indexOf(profile.id) > -1;
          if (visible && !seen[m.channel]) seen[m.channel] = m;
        });
        return seen;
      },
      subscribeMessages: function (cb) {
        listeners.push(cb);
        return function () { const i = listeners.indexOf(cb); if (i > -1) listeners.splice(i, 1); };
      },

      adminCreateUser: async function (u) {
        needAdmin();
        const l = String(u.login || '').trim().toLowerCase();
        if (!l) throw new Error('Identifiant requis');
        if (String(u.password || '').length < 8) throw new Error('Mot de passe : 8 caractères minimum');
        if (db.profiles.some(function (x) { return x.login === l; })) throw new Error('Identifiant déjà utilisé : ' + l);
        const id = uid();
        db.profiles.push({ id: id, login: l, role: u.role || 'commercial', active: true,
          first_name: u.first_name || '', last_name: u.last_name || '', email: u.email || '', phone: u.phone || '',
          address: '', vat_number: '', iban: '', created_at: new Date().toISOString(), _pw: u.password });
        save(db); return id;
      },
      adminSetPassword: async function (id, pw) {
        needAdmin();
        if (String(pw || '').length < 8) throw new Error('Mot de passe : 8 caractères minimum');
        db.profiles.filter(function (x) { return x.id === id; })[0]._pw = pw; save(db);
      },
      adminDeleteUser: async function (id) {
        needAdmin();
        if (id === profile.id) throw new Error('Impossible de supprimer son propre compte');
        db.profiles = db.profiles.filter(function (x) { return x.id !== id; });
        db.sales.forEach(function (s) { if (s.commercial_id === id) s.commercial_id = null; });
        save(db);
      },
      adminUpdateProfile: async function (id, fields) {
        needAdmin();
        Object.assign(db.profiles.filter(function (x) { return x.id === id; })[0], fields);
        save(db);
      },

      resetDemo: function () { try { localStorage.removeItem(KEY); sessionStorage.removeItem('vd-demo-session'); } catch (_) {} }
    };
  }

  /* ============================================================
     CHOIX DU MODE
     ============================================================ */
  const cfg = window.VD_CONFIG || {};
  const configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const isProd = /(^|\.)vadiliondigital\.be$/.test(location.hostname);
  let wantDemo = false;
  try { wantDemo = new URLSearchParams(location.search).get('demo') === '1'; } catch (_) {}

  // En production, une fois Supabase branché, la démo n'est plus accessible
  if (configured && isProd) wantDemo = false;

  if (configured && !wantDemo && window.supabase) {
    window.VD_API = SupabaseApi(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  } else if (wantDemo || (!configured && !isProd)) {
    window.VD_API = DemoApi();
  } else {
    window.VD_API = null; // en configuration
  }
})();
