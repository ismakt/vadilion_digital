'use strict';

/* ============================================================
   SOLUTIONS & RÉALISATIONS — SOURCE UNIQUE DE VÉRITÉ
   ------------------------------------------------------------
   SOLUTIONS : ce que Vadilion Digital propose aux clients.
   WORKS     : ce qui a déjà été construit (onglet Réalisations).
   Le français est la source de vérité. Le néerlandais et l'anglais suivent.

   Tout est affiché directement sur la carte (pas de fiche).

   SOLUTIONS — champs : id, art (clé art.js)
     Par langue : name, lead (accroche), label + text (détail)

   WORKS — champs : id, art
     Par langue : name, line, text (essence du projet, 2 phrases max)
   ============================================================ */

const SOLUTIONS = [
  {
    id: 'applications-internes', art: 'tools',
    fr: { name: 'Applications internes',
      lead: 'Votre propre outil de gestion, pensé pour votre façon de travailler.',
      label: 'Application sur mesure\u00a0:',
      text: 'tâches automatisées, suivi de l\u2019activité, stocks, plannings et plus.' },
    nl: { name: 'Interne applicaties',
      lead: 'Uw eigen beheertool, afgestemd op uw manier van werken.',
      label: 'Applicatie op maat:',
      text: 'geautomatiseerde taken, opvolging van de activiteit, voorraad, planningen en meer.' },
    en: { name: 'Internal apps',
      lead: 'Your own management tool, built around the way you work.',
      label: 'Custom app:',
      text: 'automated tasks, activity tracking, stock, schedules and more.' }
  },
  {
    id: 'business-essentials', art: 'apps',
    fr: { name: 'Business Essentials',
      lead: 'Une présence en ligne à la hauteur de votre établissement.',
      label: 'Site web moderne\u00a0:',
      text: 'présentation soignée, prise de rendez-vous, espace clients et plus.' },
    nl: { name: 'Business Essentials',
      lead: 'Een online aanwezigheid die uw zaak waardig is.',
      label: 'Moderne website:',
      text: 'verzorgde voorstelling, online afspraken, klantenzone en meer.' },
    en: { name: 'Business Essentials',
      lead: 'An online presence that lives up to your business.',
      label: 'Modern website:',
      text: 'polished presentation, online booking, customer area and more.' }
  }
];

const WORKS = [
  {
    id: 'aktam', art: 'aktam',
    fr: { name: 'Aktam',
      line: 'Plateforme de coursiers en ville.',
      text: 'Tous les commerces de votre ville livrables chez vous grâce à un réseau de coursiers.' },
    nl: { name: 'Aktam',
      line: 'Koeriersplatform in de stad.',
      text: 'Alle handelszaken in uw stad aan huis geleverd, dankzij een netwerk van koeriers.' },
    en: { name: 'Aktam',
      line: 'City courier platform.',
      text: 'Every shop in your city delivered to your door, through a network of couriers.' }
  },
  {
    id: 'smart-in', art: 'map',
    fr: { name: 'Smart-In',
      line: "Outil d'intelligence territoriale.",
      text: 'Une adresse suffit pour analyser le quartier\u00a0: prix, sécurité, composition culturelle, tendances, projets urbains, etc.' },
    nl: { name: 'Smart-In',
      line: 'Tool voor buurtanalyse.',
      text: 'Eén adres volstaat om de buurt te analyseren: prijzen, veiligheid, culturele samenstelling, trends, stadsprojecten enz.' },
    en: { name: 'Smart-In',
      line: 'Location intelligence tool.',
      text: 'One address is enough to analyse the neighbourhood: prices, safety, cultural makeup, trends, urban projects and more.' }
  },
  {
    id: 'prospection-tool', art: 'route',
    fr: { name: 'Prospection Tool',
      line: 'Outil des tournées commerciales.',
      text: 'Organisation de la tournée et suivi des résultats de prospection.' },
    nl: { name: 'Prospection Tool',
      line: 'Tool voor commerciële rondes.',
      text: 'Planning van de ronde en opvolging van de prospectieresultaten.' },
    en: { name: 'Prospection Tool',
      line: 'Field sales round planner.',
      text: 'Plans the sales round and tracks prospecting results.' }
  },
  {
    id: 'city-by-night', art: 'night',
    fr: { name: 'City by Night',
      line: "L'essentiel, livré la nuit.",
      text: 'Quand tout est fermé, City by Night prend le relais\u00a0: produits essentiels, repas, pharmacie et courses livrés à domicile.' },
    nl: { name: 'City by Night',
      line: "Het essentiële, 's nachts geleverd.",
      text: 'Als alles dicht is, neemt City by Night het over: basisproducten, maaltijden, apotheek en boodschappen aan huis geleverd.' },
    en: { name: 'City by Night',
      line: 'The essentials, delivered at night.',
      text: 'When everything is closed, City by Night takes over: essentials, meals, pharmacy and groceries delivered to your door.' }
  },
  {
    id: 'wasabi-dolce', art: 'direct',
    fr: { name: 'Wasabi & Dolce',
      line: "L'alternative aux plateformes monopolistes.",
      text: "Wasabi pour les restaurants, Dolce pour les hôtels. Les clients fidèles commandent et réservent en direct, et l'établissement économise l'essentiel des commissions." },
    nl: { name: 'Wasabi & Dolce',
      line: 'Het alternatief voor de monopolieplatformen.',
      text: 'Wasabi voor restaurants, Dolce voor hotels. Vaste klanten bestellen en reserveren rechtstreeks, en de zaak bespaart het grootste deel van de commissies.' },
    en: { name: 'Wasabi & Dolce',
      line: 'The alternative to monopoly platforms.',
      text: 'Wasabi for restaurants, Dolce for hotels. Loyal customers order and book directly, and the business saves most of the commission.' }
  }
];

(function validate() {
  SOLUTIONS.concat(WORKS).forEach(function (w) {
    if (w.art && window.ART && !window.ART[w.art]) console.warn('[works] illustration manquante :', w.art, '→', w.id);
    ['fr', 'nl', 'en'].forEach(function (l) {
      if (!w[l]) console.warn('[works] traduction manquante :', l, '→', w.id);
    });
  });
})();

window.SOLUTIONS    = Object.freeze(SOLUTIONS);
window.WORKS        = Object.freeze(WORKS);
