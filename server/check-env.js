// Controlli di avvio. Va importato per primo da index.js, prima di aprire il database.
import fs from 'node:fs';

// Serve a `npm run dev:server`: --env-file-if-exists insieme a --watch fallisce se il file .env manca.
// Le variabili già presenti nell'ambiente hanno la precedenza.
if (fs.existsSync('.env')) process.loadEnvFile('.env');

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Errore: JWT_SECRET è obbligatorio in produzione. Vedi README.md.');
    process.exit(1);
  }
  console.warn('[warn] JWT_SECRET non impostato: uso un segreto di sviluppo.');
}
