# PronoSport-IA v4 (Validation de Paiements Sécurisée + API-Sports + PWABuilder)

## Nouveautés v4
- `api/_lib/store.js` : stockage persistant compatible **Upstash Redis REST** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) avec repli mémoire local.
- `api/verify-payment.js` :
  - Contrôle anti-doublon persistant (`isTxUsed` / `markTxUsed`).
  - **USDT BEP20** : vérification du statut on-chain via `BSCSCAN_API_KEY` (+ contrôle destinataire `BEP20_RECEIVE_ADDRESS`).
  - **Mobile Money** : enregistrement en `PENDING_REVIEW` jusqu'à confirmation par webhook signé.
- `api/webhooks/payment.js` : vérification de signature HMAC-SHA256 (`PAYMENT_WEBHOOK_SECRET`), idempotence et activation automatique.
- `api/subscription-status.js` : endpoint GET de synchronisation du statut VIP et de la date d'expiration (`expiresAt`).
- `sw.js` : mis à jour en `pronosport-ia-v4`.

## Variables d'environnement Vercel
- `API_SPORTS_KEY` : clé API-Football active.
- `BSCSCAN_API_KEY` : clé BscScan pour USDT BEP20.
- `BEP20_RECEIVE_ADDRESS` : votre adresse wallet de réception (optionnel mais recommandé).
- `PAYMENT_WEBHOOK_SECRET` : secret HMAC pour authentifier le webhook Mobile Money.
- `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` : persistance production sur Vercel.
