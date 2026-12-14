'use strict';

/* ============================================================
   SOLUTIONS & RÉALISATIONS — SOURCE UNIQUE DE VÉRITÉ
   ------------------------------------------------------------
   SOLUTIONS : ce que Vadilion Digital propose aux clients.
   WORKS     : ce qui a déjà été construit (onglet Réalisations).
   Le français est la source de vérité. L'anglais suit.

   Tout est affiché directement sur la carte (pas de fiche).

   SOLUTIONS — champs : id, art (clé art.js)
     Par langue : name, text

   WORKS — champs : id, art
     Par langue : name, line, text (essence du projet, 2 phrases max)
   ============================================================ */

const SOLUTIONS = [
  {
    id: 'applications-sites', art: 'apps',
    fr: { name: 'Applications & sites', text: 'Applications web et mobiles, sites vitrines, espaces clients.' },
    en: { name: 'Apps & websites',      text: 'Web and mobile apps, showcase websites, customer portals.' }
  },
  {
    id: 'outils-internes', art: 'tools',
    fr: { name: 'Outils internes', text: 'Des outils métier adaptés à vos process\u00a0: planning, suivi, gestion.' },
    en: { name: 'Internal tools',  text: 'Business tools built around your processes: scheduling, tracking, management.' }
  },
  {
    id: 'automatisation', art: 'flow',
    fr: { name: 'Automatisation', text: "Gain de temps et de productivité.<br>Moins d'erreurs, plus de résultat." },
    en: { name: 'Automation',     text: 'Save time, boost productivity.<br>Fewer errors, better results.' }
  },
  {
    id: 'tableaux-de-bord', art: 'dash',
    fr: { name: 'Tableaux de bord', text: 'Vos données centralisées, vos indicateurs suivis en temps réel.' },
    en: { name: 'Dashboards',       text: 'Your data in one place, your indicators tracked in real time.' }
  }
];

const WORKS = [
  {
    id: 'aktam', art: 'aktam',
    fr: { name: 'AKTAM',
      line: 'La plateforme de coursiers en ville.',
      text: "Un colis à récupérer, un document à déposer ? Commandez un retrait et une livraison, de n'importe où à n'importe où dans votre ville : un coursier s'en charge." },
    en: { name: 'AKTAM',
      line: 'The city courier platform.',
      text: 'A parcel to collect, a document to drop off? Book a pick-up and a delivery, from anywhere to anywhere in your city: a courier takes care of it.' }
  },
  {
    id: 'smart-in', art: 'map',
    fr: { name: 'Smart-In',
      line: "L'outil d'intelligence territoriale.",
      text: "Une adresse suffit pour analyser le quartier\u00a0: qui y vit, qui y passe, qui y consomme, et quelle concurrence est déjà présente." },
    en: { name: 'Smart-In',
      line: 'The location intelligence tool.',
      text: 'One address is enough to analyse the neighbourhood: who lives there, who passes by, who spends there, and what competition is already present.' }
  },
  {
    id: 'prospection-tool', art: 'route',
    fr: { name: 'Prospection Tool',
      line: "L'outil des tournées commerciales.",
      text: "Les visites du jour sont classées dans l'ordre de la route, lancées dans Waze et suivies jusqu'à la relance. Le commercial retrouve sa progression sur tous ses appareils." },
    en: { name: 'Prospection Tool',
      line: 'The field sales round planner.',
      text: "The day's visits are sorted in road order, launched in Waze and tracked through to follow-up. Sales reps pick up their progress on any device." }
  },
  {
    id: 'city-by-night', art: 'night',
    fr: { name: 'City by Night',
      line: "L'essentiel, livré la nuit.",
      text: 'Quand tout est fermé, City by Night prend le relais : repas, pharmacie, courses et produits du quotidien livrés à domicile, de 18h à 8h du matin.' },
    en: { name: 'City by Night',
      line: 'The essentials, delivered at night.',
      text: 'When everything is closed, City by Night takes over: meals, pharmacy, groceries and everyday items delivered to your door, from 6 pm to 8 am.' }
  },
  {
    id: 'wasabi-dolce', art: 'direct',
    fr: { name: 'Wasabi & Dolce',
      line: "L'alternative aux plateformes monopolistes.",
      text: "Wasabi pour les restaurants, Dolce pour les hôtels. Les clients fidèles commandent et réservent en direct, et l'établissement économise l'essentiel des commissions des grandes plateformes." },
    en: { name: 'Wasabi & Dolce',
      line: 'The alternative to monopoly platforms.',
      text: 'Wasabi for restaurants, Dolce for hotels. Loyal customers order and book directly, and the business saves most of the commission charged by the big platforms.' }
  }
];

(function validate() {
  SOLUTIONS.concat(WORKS).forEach(function (w) {
    if (w.art && window.ART && !window.ART[w.art]) console.warn('[works] illustration manquante :', w.art, '→', w.id);
    ['fr', 'en'].forEach(function (l) {
      if (!w[l]) console.warn('[works] traduction manquante :', l, '→', w.id);
    });
  });
})();

window.SOLUTIONS    = Object.freeze(SOLUTIONS);
window.WORKS        = Object.freeze(WORKS);
