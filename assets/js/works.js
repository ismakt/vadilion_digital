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
      line: 'Plateforme de livraison locale P2P.',
      text: "Dans l'esprit d'Uber ou de Glovo, mais avec un concept différenciant\u00a0: elle connecte habitants et livreurs, et permet de commander à domicile dans tous les commerces de la ville." },
    nl: { name: 'Aktam',
      line: 'Lokaal P2P-leveringsplatform.',
      text: 'In de geest van Uber of Glovo, maar met een onderscheidend concept: het verbindt inwoners en koeriers, zodat u bij alle handelszaken in de stad kunt bestellen met levering aan huis.' },
    en: { name: 'Aktam',
      line: 'Local P2P delivery platform.',
      text: 'In the spirit of Uber or Glovo, but with a distinctive concept: it connects residents and couriers, making home delivery possible from every shop in town.' }
  },
  {
    id: 'smart-in', art: 'map',
    fr: { name: 'Smart-In',
      line: "Outil d'intelligence territoriale.",
      text: "Une image réelle, transparente et chiffrée de chaque quartier, pour préparer sereinement un investissement immobilier, l'ouverture d'une enseigne ou un projet de vie." },
    nl: { name: 'Smart-In',
      line: 'Tool voor buurtanalyse.',
      text: 'Een reëel, transparant en becijferd beeld van elke wijk, om een vastgoedinvestering, de opening van een winkel of een levensproject goed voor te bereiden.' },
    en: { name: 'Smart-In',
      line: 'Location intelligence tool.',
      text: 'A real, transparent, data-driven picture of each neighbourhood, to plan a property investment, a store opening or a life project with confidence.' }
  },
  {
    id: 'wasabi-dolce', art: 'direct',
    fr: { name: 'Wasabi & Dolce',
      line: 'Plateformes alternatives aux grands monopoles.',
      text: "Wasabi pour les restaurants, Dolce pour les hôtels, face aux géants comme Uber ou Booking. Les clients réguliers passent en direct, et l'établissement récupère le manque à gagner des commissions." },
    nl: { name: 'Wasabi & Dolce',
      line: 'Alternatieven voor de grote monopolies.',
      text: 'Wasabi voor restaurants, Dolce voor hotels, als alternatief voor reuzen als Uber of Booking. Vaste klanten bestellen rechtstreeks, en de zaak recupereert wat ze aan commissies verloor.' },
    en: { name: 'Wasabi & Dolce',
      line: 'Alternatives to the big monopolies.',
      text: 'Wasabi for restaurants, Dolce for hotels, as an alternative to giants like Uber or Booking. Regular customers go direct, and the business wins back the revenue lost to commissions.' }
  },
  {
    id: 'prospection-tool', art: 'route',
    fr: { name: 'Prospection Tool',
      line: 'Outil de prospection.',
      text: 'Suivi des prospects, notes en temps réel, vue carte, contacts et exports\u00a0: sur le terrain, la prise de notes et le suivi deviennent beaucoup plus simples.' },
    nl: { name: 'Prospection Tool',
      line: 'Prospectietool.',
      text: 'Opvolging van prospecten, notities in realtime, kaartweergave, contacten en exports: notities nemen en opvolgen op het terrein wordt een stuk eenvoudiger.' },
    en: { name: 'Prospection Tool',
      line: 'Prospecting tool.',
      text: 'Lead tracking, real-time notes, map view, contacts and exports: note-taking and follow-up in the field become much easier.' }
  },
  {
    id: 'city-by-night', art: 'night',
    fr: { name: 'City by Night',
      line: 'Plateforme de livraison de nuit.',
      text: 'Les produits essentiels des magasins livrés la nuit, quand tout le reste est fermé.' },
    nl: { name: 'City by Night',
      line: 'Platform voor nachtlevering.',
      text: "Essentiële winkelproducten 's nachts geleverd, wanneer al de rest gesloten is." },
    en: { name: 'City by Night',
      line: 'Night-time delivery platform.',
      text: 'Essential shop products delivered at night, when everything else is closed.' }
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
