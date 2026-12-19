'use strict';

/* Empêche les navigateurs mobiles de restaurer eux-mêmes la position de
   scroll d'une visite précédente (retour arrière, onglet remis au premier
   plan, etc.). Sans ça, le navigateur peut réappliquer sa propre position
   avant ou après notre reset, ce qui donne l'impression que la page
   s'ouvre "scrollée". */
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

function resetPageScroll() {
  window.scrollTo(0, 0);

  document.querySelectorAll('.view').forEach(view => {
    view.scrollTop = 0;
    view.scrollLeft = 0;
  });
}

/* "load" couvre le premier chargement classique de la page. */
window.addEventListener('load', resetPageScroll);

/* "pageshow" couvre les cas où le navigateur restaure la page depuis son
   cache (bfcache) au lieu de la recharger — très courant sur mobile quand
   on revient sur l'onglet, qu'on navigue en arrière, ou que le navigateur
   remet l'appli au premier plan. Dans ces cas-là, "load" ne se redéclenche
   PAS, donc resetPageScroll() ne serait jamais rappelé sans ce listener. */
window.addEventListener('pageshow', function (e) {
  if (e.persisted) resetPageScroll();
});

/* ============================================================
   ÉTAT GLOBAL
   ============================================================ */
let currentLang = 'fr';
let currentView = 'home';

const mqDesktop = window.matchMedia('(min-width: 860px)');

const $  = function (sel) { return document.querySelector(sel); };
const $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

/* ============================================================
   FRAGMENTS RÉUTILISABLES
   ============================================================ */
function art(key) { return window.getArt ? window.getArt(key) : ''; }

/* Carte solution : illustration, nom, accroche, détail. */
function solutionCardHtml(o) {
  const t = o[currentLang];
  return '<article class="card sol-card">'
    +   '<div class="thumb">' + art(o.art) + '</div>'
    +   '<div class="card-body">'
    +     '<h3>' + t.name + '</h3>'
    +     '<p class="line">' + t.lead + '</p>'
    +     '<p class="desc"><b>' + t.label + '</b> ' + t.text + '</p>'
    +   '</div>'
    + '</article>';
}

/* Carte réalisation : illustration, nom, accroche, description. */
function workCardHtml(w) {
  const t = w[currentLang];
  return '<article class="card work-card">'
    +   '<div class="thumb">' + art(w.art) + '</div>'
    +   '<div class="card-body">'
    +     '<h3>' + t.name + '</h3>'
    +     (t.line ? '<p class="line">' + t.line + '</p>' : '')
    +     '<p class="desc">' + t.text + '</p>'
    +   '</div>'
    + '</article>';
}

/* ============================================================
   RENDU DES SECTIONS
   ============================================================ */
function renderHeroArt() {
  const el = $('#hero-art');
  if (el) el.innerHTML = art('hero');
}

function renderWorks() {
  const rail = $('#work-rail');
  if (!rail || !window.WORKS) return;
  rail.innerHTML = window.WORKS
    .map(workCardHtml)
    .join('');
}

function renderSolutions() {
  const grid = $('#solution-grid');
  if (grid && window.SOLUTIONS) grid.innerHTML = window.SOLUTIONS.map(solutionCardHtml).join('');
}

function renderAll() {
  renderHeroArt();
  renderSolutions();
  renderWorks();
}

/* ============================================================
   VUES / TIROIR / MODALES
   ============================================================ */
function showView(view) {
  if (!$('#v-' + view)) return;
  currentView = view;
  $$('.view').forEach(function (v) { v.classList.toggle('is-on', v.id === 'v-' + view); });
  $('#v-' + view).scrollTop = 0;
  $$('.nav-d button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.view === view); });
  $$('.drawer .nav-link').forEach(function (b) { b.classList.toggle('is-on', b.dataset.view === view); });
  closeDrawer();
}

function openDrawer() {
  $('#drawerWrap').classList.add('is-open');
  $('#drawerWrap').setAttribute('aria-hidden', 'false');
  $('#burger').setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  $('#drawerWrap').classList.remove('is-open');
  $('#drawerWrap').setAttribute('aria-hidden', 'true');
  $('#burger').setAttribute('aria-expanded', 'false');
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  closeDrawer();
  modal.classList.add('is-open');
  const main = $('#main-content');
  if (main) main.classList.add('blur-background');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('is-open');
  const main = $('#main-content');
  if (main) main.classList.remove('blur-background');
}

window.openModal  = openModal;
window.closeModal = closeModal;
window.WASABI_SIM_CONTACT = function () { openModal('contactModal'); };

function openSimulator(trigger) {
  if (typeof window.openWasabiSimulator === 'function') {
    window.openWasabiSimulator(currentLang, trigger);
  } else {
    console.warn('[main] wasabi_simulator.js non chargé — bascule sur la modale contact.');
    openModal('contactModal');
  }
}

/* ============================================================
   ÉVÉNEMENTS
   ============================================================ */
document.addEventListener('click', function (e) {
  const t = e.target;

  /* Liens externes : on laisse faire */
  if (t.closest('a[href^="http"]')) return;

  /* Fermetures */
  if (t.id === 'drawerWrap' || t.closest('#drawer-close'))     { closeDrawer(); return; }

  const closeBtn = t.closest('[data-close-modal]');
  if (closeBtn) { closeModal(closeBtn.dataset.closeModal); return; }
  if (t.classList && t.classList.contains('modal')) { closeModal(t.id); return; }

  /* Ouvertures */
  if (t.closest('#burger')) { openDrawer(); return; }

  const openBtn = t.closest('[data-open-modal]');
  if (openBtn) { openModal(openBtn.dataset.openModal); return; }

  if (t.closest('[data-open-contact]'))   { openModal('contactModal'); return; }
  if (t.closest('[data-open-simulator]')) { openSimulator(t); return; }

  /* Navigation */
  const navBtn = t.closest('[data-view]');
  if (navBtn) showView(navBtn.dataset.view);
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    $$('.modal.is-open').forEach(function (m) { closeModal(m.id); });
    closeDrawer();
  }
});

mqDesktop.addEventListener('change', function () {
  if (mqDesktop.matches) closeDrawer();
});

/* ============================================================
   EMAILJS — FORMULAIRE DE CONTACT
   ============================================================ */
function initContactForm() {
  const btn = $('#btn-send');
  if (!btn || !window.emailjs) return;

  emailjs.init('Y9G1UYj9VZqrRmSG1');

  btn.addEventListener('click', function () {
    const name    = $('#contact-name').value.trim();
    const contact = $('#contact-info').value.trim();
    const message = $('#contact-message').value.trim();

    if (!name || !contact || !message) {
      alert(L('fillAll'));
      return;
    }

    const label = btn.textContent;
    btn.disabled    = true;
    btn.textContent = L('sending');

    emailjs.send('service_41z5e5b', 'template_9s39ygw', {
      name: name, contact: contact, message: message, source: 'Vadilion Digital'
    })
      .then(function () {
        alert(L('sent'));
        closeModal('contactModal');
        $('#contact-name').value    = '';
        $('#contact-info').value    = '';
        $('#contact-message').value = '';
      })
      .catch(function (err) {
        console.error(err);
        alert(L('sendError'));
      })
      .finally(function () {
        btn.disabled    = false;
        btn.textContent = label;
      });
  });
}

/* ============================================================
   TRADUCTIONS
   ------------------------------------------------------------
   Clés = id d'élément dans index.html.
   Les chaînes générées par le JS sont dans STRINGS, lues par L().
   ============================================================ */
const STRINGS = {
  fr: { fillAll: 'Veuillez remplir tous les champs.', sending: 'Envoi…',
        sent: 'Message envoyé ✅', sendError: "Erreur lors de l'envoi ❌" },
  nl: { fillAll: 'Gelieve alle velden in te vullen.', sending: 'Verzenden…',
        sent: 'Bericht verzonden ✅', sendError: 'Fout bij het verzenden ❌' },
  en: { fillAll: 'Please fill in all fields.', sending: 'Sending…',
        sent: 'Message sent ✅', sendError: 'Sending failed ❌' }
};

function L(key) { return STRINGS[currentLang][key]; }

const translations = {
  fr: {
    'nav-home': 'Accueil', 'nav-solutions': 'Solutions', 'nav-works': 'Réalisations',

    'kicker-1': 'B2B',
    'hero-title': 'Des solutions digitales sur mesure pour les entreprises.',
    'hero-lede': 'Nous adaptons la technologie à vos besoins pour résoudre vos problématiques, automatiser vos tâches et faciliter votre quotidien.',
    'hero-cta1': 'Voir nos solutions',
    'hero-cta2': 'Prendre rendez-vous',

    'solutions-kicker': 'Nos solutions',
    'solutions-title': 'Développement sur mesure.',
    'cta-btn': 'Contactez-nous',

    'works-title': 'Réalisations',
    'works-sub': 'Fort de notre expérience, nous accompagnons nos clients depuis plus de 5 ans.',
    'works-sub2': 'Parmi les solutions que nous avons réalisées figurent notamment\u00a0:',
    'works-more': "Et de nombreux autres projets. Chaque solution est adaptée à l'entreprise qui nous l'a confiée\u00a0: elles ne sont donc pas consultables en ligne.",


    'dnav-home': 'Accueil', 'dnav-solutions': 'Solutions', 'dnav-works': 'Réalisations',
    'dnav-offices': 'Bureaux', 'dnav-cta': 'Prendre rendez-vous',

    'offices-link': 'Bureaux', 'contact-footer-link': 'Contact',

    'contact-text': 'Contactez-nous', 'contact-text2': 'Décrivez votre besoin, nous revenons vers vous rapidement.', 'btn-send': 'Envoyer',
    'offices': 'Bureaux', 'office1-city': 'Bruxelles',
    'office-note': '*Uniquement sur rendez-vous.'
  },

  nl: {
    'nav-home': 'Home', 'nav-solutions': 'Oplossingen', 'nav-works': 'Realisaties',

    'kicker-1': 'B2B',
    'hero-title': 'Digitale oplossingen op maat voor bedrijven.',
    'hero-lede': 'Wij stemmen technologie af op uw noden om uw uitdagingen op te lossen, uw taken te automatiseren en uw dagelijkse werk te vereenvoudigen.',
    'hero-cta1': 'Bekijk onze oplossingen',
    'hero-cta2': 'Afspraak maken',

    'solutions-kicker': 'Onze oplossingen',
    'solutions-title': 'Ontwikkeling op maat.',
    'cta-btn': 'Contacteer ons',

    'works-title': 'Realisaties',
    'works-sub': 'Dankzij onze ervaring begeleiden we onze klanten al meer dan 5 jaar.',
    'works-sub2': 'Tot de oplossingen die we realiseerden, behoren onder meer:',
    'works-more': 'En nog vele andere projecten. Elke oplossing is afgestemd op het bedrijf dat ze ons toevertrouwde en is daarom niet online te bekijken.',

    'dnav-home': 'Home', 'dnav-solutions': 'Oplossingen', 'dnav-works': 'Realisaties',
    'dnav-offices': 'Kantoren', 'dnav-cta': 'Afspraak maken',

    'offices-link': 'Kantoren', 'contact-footer-link': 'Contact',

    'contact-text': 'Contacteer ons', 'contact-text2': 'Beschrijf uw behoefte, wij nemen snel contact met u op.', 'btn-send': 'Verzenden',
    'offices': 'Kantoren', 'office1-city': 'Brussel',
    'office-note': '*Enkel op afspraak.'
  },

  en: {
    'nav-home': 'Home', 'nav-solutions': 'Solutions', 'nav-works': 'Our work',

    'kicker-1': 'B2B',
    'hero-title': 'Custom digital solutions for businesses.',
    'hero-lede': 'We shape technology around your needs to solve your challenges, automate your tasks and make your day-to-day easier.',
    'hero-cta1': 'See our solutions',
    'hero-cta2': 'Book a meeting',

    'solutions-kicker': 'Our solutions',
    'solutions-title': 'Custom development.',
    'cta-btn': 'Contact us',

    'works-title': 'Our work',
    'works-sub': 'Drawing on our experience, we have been supporting our clients for more than 5 years.',
    'works-sub2': 'The solutions we have built include:',
    'works-more': 'And many other projects. Each solution is tailored to the business that entrusted it to us, so they are not available to view online.',



    'dnav-home': 'Home', 'dnav-solutions': 'Solutions', 'dnav-works': 'Our work',
    'dnav-offices': 'Offices', 'dnav-cta': 'Book a meeting',

    'offices-link': 'Offices', 'contact-footer-link': 'Contact',

    'contact-text': 'Contact us', 'contact-text2': 'Tell us what you need and we will get back to you quickly.', 'btn-send': 'Send',
    'offices': 'Offices', 'office1-city': 'Brussels',
    'office-note': '*By appointment only.'
  }
};

const placeholders = {
  fr: { 'contact-name': 'Nom',  'contact-info': 'E-mail ou téléphone', 'contact-message': 'Comment pouvons-nous vous aider\u00a0?' },
  nl: { 'contact-name': 'Naam', 'contact-info': 'E-mail of telefoon',  'contact-message': 'Hoe kunnen we u helpen?' },
  en: { 'contact-name': 'Name', 'contact-info': 'Email or phone',      'contact-message': 'How can we help you?' }
};

function setLanguage(lang) {
  const dict = translations[lang];
  if (!dict) return;
  currentLang = lang;

  Object.keys(dict).forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    /* Boutons avec icône : on ne remplace que le premier nœud texte. */
    const textNode = Array.prototype.find.call(el.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim();
    });
    if (textNode) textNode.textContent = dict[id];
    else el.textContent = dict[id];
  });

  Object.keys(placeholders[lang]).forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.placeholder = placeholders[lang][id];
  });

  ['fr', 'nl', 'en'].forEach(function (l) {
    const b = $('#' + l + '-btn');
    if (b) b.classList.toggle('is-on', l === lang);
  });
  document.documentElement.lang = lang;

  if (typeof window.closeWasabiSimulator === 'function') window.closeWasabiSimulator();

  renderAll();
}

['fr', 'nl', 'en'].forEach(function (lang) {
  const el = $('#' + lang + '-btn');
  if (!el) return;
  el.addEventListener('click', function () { setLanguage(lang); });
  el.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLanguage(lang); }
  });
});

/* ============================================================
   INITIALISATION
   ------------------------------------------------------------
   setLanguage('fr') applique les traductions dès le premier
   chargement : le HTML statique et translations.fr ne peuvent
   plus diverger.
   ============================================================ */
/* Navigateur réglé en néerlandais : le site s'ouvre en NL. */
function initialLang() {
  try {
    const l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    if (l.indexOf('nl') === 0) return 'nl';
  } catch (_) {}
  return 'fr';
}

setLanguage(initialLang());
initContactForm();
showView('home');
