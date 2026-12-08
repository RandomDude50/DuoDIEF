import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { applyStoredTheme } from './lib/theme.js';
import './styles.css';

applyStoredTheme(); // prima del primo render, per non mostrare i colori di default

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
