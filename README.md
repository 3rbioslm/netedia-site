# Netedia — site (Cloudflare Pages)

Site statique FR/NL/EN + Functions Cloudflare (`functions/`) : formulaire de contact, admin (`/admin`), images, statistiques anonymes, pages de détail et sitemap dynamique.

## Déploiement
1. Pousser le dossier sur GitHub, puis Cloudflare > Workers & Pages > Create > Pages > Connect to Git. Build command : vide. Output directory : `/`.
2. Storage & Databases > D1 > créer la base `netedia`, puis projet Pages > Settings > Bindings > Add > D1 database, variable `DB`. Redéployer.
3. Settings > Variables and Secrets (type Secret) :
   - `ADMIN_PASSWORD` (long et unique)
   - `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (ex. `Netedia <contact@netedia.be>`), `CONTACT_TO_EMAIL`
   - `TOTP_SECRET` (2FA, généré depuis /admin > Sécurité)
4. Custom domains : ajouter `netedia.be`.

Ne pas activer « Web Analytics » automatique de Cloudflare (bloqué par la CSP ; le site a son propre comptage anonyme).
