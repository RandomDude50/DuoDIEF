// Controlli di avvio. Va importato per primo da index.js, prima di aprire il database.
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Errore: JWT_SECRET è obbligatorio in produzione. Vedi README.md.');
    process.exit(1);
  }
  console.warn('[warn] JWT_SECRET non impostato: uso un segreto di sviluppo.');
}
