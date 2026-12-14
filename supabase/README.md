# Espace commercial : mise en service

L'espace commercial (`vadiliondigital.be/commercial`) est une page statique.
Les comptes, ventes, catalogue et messages sont stockés dans **Supabase**
(base Postgres + authentification + temps réel). Tant que Supabase n'est pas
branché, la page affiche « Espace en configuration » en production.

Démo sans Supabase, avec des données fictives enregistrées dans le navigateur
(désactivée en production une fois Supabase branché) :
`/commercial/?demo=1` (identifiants `admin`, `julie` ou `marc`, mot de passe `demo1234`).

## 1. Créer le projet Supabase

1. Créer un compte sur supabase.com, puis **New project** (région : Europe, Frankfurt ou Paris).
2. Noter le mot de passe de la base dans un gestionnaire de mots de passe.

## 2. Créer les tables

1. **SQL Editor → New query**.
2. Coller tout le contenu de `supabase/schema.sql`, puis **Run**.
   Le script peut être relancé sans risque : il ne supprime aucune donnée.

## 3. Fermer les inscriptions publiques

**Authentication → Sign In / Providers → Email** :

- **Allow new users to sign up** : désactivé (seul l'admin crée les comptes) ;
- **Confirm email** : désactivé.

## 4. Créer le premier compte admin

Dans le SQL Editor (remplacer les valeurs) :

```sql
select admin_create_user('admin', 'UnMotDePasseSolide', 'Prénom', 'Nom', 'admin');
```

Les commerciaux se créent ensuite depuis l'espace, onglet **Commerciaux**,
ou dans le SQL Editor :

```sql
select admin_create_user('julie.martin', 'MotDePasse123', 'Julie', 'Martin');
```

Autres commandes utiles :

```sql
-- Changer un mot de passe
select admin_set_password((select id from profiles where login = 'julie.martin'), 'NouveauMotDePasse');

-- Supprimer un compte (ses ventes restent, avec son nom)
select admin_delete_user((select id from profiles where login = 'julie.martin'));
```

## 5. Brancher le site

**Project Settings → API** : copier **Project URL** et la clé **anon public**
dans `commercial/config.js` :

```js
window.VD_CONFIG = {
  SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ...'
};
```

La clé `anon` est faite pour être publique : les règles de sécurité (RLS) de
`schema.sql` limitent ce que chacun peut lire et écrire. Ne jamais mettre la clé
`service_role` dans le site.

## 6. Renseigner le catalogue

Connecté en admin, onglet **Catalogue** : indiquer pour chaque app et chaque
service le prix de vente HTVA et le pourcentage de commission. Un prix vide
s'affiche « Sur devis ». Les liens des apps se modifient au même endroit.

## Qui voit quoi

| | Commercial | Admin |
|---|---|---|
| Apps et services publiés, prix, commissions | oui | oui (et les fiches masquées) |
| Ses propres ventes et commissions | oui | toutes les ventes |
| Profils de l'équipe | oui (comptes actifs) | oui, modification et suppression |
| Canal Général | lecture et écriture | lecture et écriture |
| Messages privés | les siens | les siens, plus lecture de ceux entre commerciaux |

Un compte désactivé ne voit plus rien, mais garde son historique.
