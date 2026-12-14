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
      line: 'La plateforme de coursiers.',
      text: "Commandez un retrait et une livraison, de n'importe où à n'importe où dans votre ville." },
    en: { name: 'AKTAM',
      line: 'The courier platform.',
      text: 'Book a pick-up and a delivery, from anywhere to anywhere in your city.' }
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
      text: "Les visites sont classées dans l'ordre de la route, lancées dans Waze et suivies jusqu'à la relance. Chaque commercial retrouve sa progression sur tous ses appareils." },
    en: { name: 'Prospection Tool',
      line: 'The field sales round planner.',
      text: 'Visits are sorted in road order, launched in Waze and tracked through to follow-up. Each sales rep picks up their progress on any device.' }
  },
  {
    id: 'city-by-night', art: 'night',
    fr: { name: 'City by Night',
      line: "L'essentiel, livré la nuit.",
      text: "Repas, pharmacie, alimentation… tout l'essentiel livré à domicile, de 18h à 8h du matin." },
    en: { name: 'City by Night',
      line: 'The essentials, delivered at night.',
      text: 'Meals, pharmacy, groceries… all the essentials delivered to your door, from 6 pm to 8 am.' }
  },
  {
    id: 'wasabi-dolce', art: 'direct',
    fr: { name: 'Wasabi & Dolce',
      line: "L'alternative aux plateformes monopolistes.",
      text: "Wasabi pour les restaurants, Dolce pour les hôtels : les clients réguliers commandent et réservent en direct, et l'établissement économise une grande partie de la commission qu'il verserait aux grandes plateformes." },
    en: { name: 'Wasabi & Dolce',
      line: 'The alternative to monopoly platforms.',
      text: 'Wasabi for restaurants, Dolce for hotels: regular customers order and book directly, and the business saves most of the commission it would otherwise pay the big platforms.' }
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
