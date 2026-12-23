# PronoSport-IA v2 (Un seul projet Vercel + PWA PWABuilder)

Cette archive corrige l'erreur `Cannot GET /` et le `BUILD_FAILED` lié aux *rewrites* internes du preset Express sur Vercel :
- **Pas de `vercel.json`** (supprimé pour éviter le conflit avec Vercel CLI).
- **Fonctions Serverless natives** dans `api/verify-payment.js` et `api/webhooks/payment.js`.
- **PWA complète à la racine** (`index.html`, `manifest.json`, `sw.js`, `icons/`, `styles.css`, `app.js`).

## Déploiement sur Vercel (1 seul projet)
1. Remplacez les fichiers de votre dépôt GitHub `kamyeri7-stack/pronosport-ia` (branche `main`) par ceux de cette archive (et supprimez `vercel.json` s'il existe).
2. Dans Vercel (`pronosport-ia-web`) :
   - **Settings → General → Root Directory** : laissez **vide** (racine du dépôt).
   - **Framework Preset** : **Other**.
   - **Environment Variables** : `API_SPORTS_KEY` et `BSCSCAN_API_KEY`.
3. Redéployez et vérifiez `https://pronosport-ia-web.vercel.app`.
4. Collez l'URL dans **PWABuilder** pour générer l'APK Android.
