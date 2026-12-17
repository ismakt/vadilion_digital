'use strict';

/* ============================================================
   SOLUTIONS & RÉALISATIONS — SOURCE UNIQUE DE VÉRITÉ
   ------------------------------------------------------------
   SOLUTIONS : ce que Vadilion Digital propose aux clients.
   WORKS     : ce qui a déjà été construit (onglet Réalisations).
   Le français est la source de vérité. Le néerlandais et l'anglais suivent.

   Tout est affiché directement sur la carte (pas de fiche).

   SOLUTIONS — champs : id, art (clé art.js)
     Par langue : name, points (3 lignes courtes)

   WORKS — champs : id, art
     Par langue : name, line, text (essence du projet, 2 phrases max)
   ============================================================ */

const SOLUTIONS = [
  {
    id: 'application-interne', art: 'tools',
    fr: { name: 'Application interne', points: [
      'Automatisation des tâches répétitives et chronophages',
      "Vue globale et suivi de l'activité et des résultats",
      'Gestion simplifiée des stocks et des disponibilités' ] },
    nl: { name: 'Interne applicatie', points: [
      'Automatisering van repetitieve en tijdrovende taken',
      'Globaal overzicht en opvolging van activiteit en resultaten',
      'Eenvoudig beheer van voorraad en beschikbaarheid' ] },
    en: { name: 'Internal app', points: [
      'Automation of repetitive, time-consuming tasks',
      'A global view and tracking of activity and results',
      'Easier management of stock and availability' ] }
  },
  {
    id: 'application-site-vitrine', art: 'apps',
    fr: { name: 'Application & site web vitrine', points: [
      'Une présence en ligne à la hauteur de votre établissement',
      'Référencement dans les recherches Google',
      'Espace client dédié, prise de rendez-vous et historique du suivi client' ] },
    nl: { name: 'Applicatie & bedrijfswebsite', points: [
      'Een online aanwezigheid die past bij uw zaak',
      'Vindbaar in de zoekresultaten van Google',
      'Eigen klantenzone, online afspraken en opvolgingshistoriek per klant' ] },
    en: { name: 'App & showcase website', points: [
      'An online presence that matches your business',
      'Visibility in Google searches',
      'Dedicated customer area, online booking and customer history' ] }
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
