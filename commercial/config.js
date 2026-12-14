/* ============================================================
   ESPACE COMMERCIAL — CONFIGURATION
   ------------------------------------------------------------
   À remplir avec les valeurs du projet Supabase :
   Supabase → bouton « Connect » → App Frameworks
     - SUPABASE_URL                        → SUPABASE_URL
     - SUPABASE_PUBLISHABLE_KEY (ou anon)  → SUPABASE_ANON_KEY

   La clé publishable / anon est publique par conception : la sécurité repose
   sur les règles d'accès (RLS) définies dans supabase/schema.sql.
   Ne jamais mettre ici la clé « service_role » ni une clé sb_secret_….

   Tant que ces valeurs sont vides, l'espace s'ouvre en mode démo
   (données fictives) sur les aperçus, et affiche « en configuration »
   sur vadiliondigital.be. Le mode démo reste accessible partout
   avec ?demo=1.
   ============================================================ */
window.VD_CONFIG = {
  SUPABASE_URL: 'https://bbtsunowtjqwazoeevuj.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_6-nKu7IUWh4V8byekhYs5w_vwdJKkHm'
};
