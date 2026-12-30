import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@/shared/styles/tokens.css';
import '@/shared/styles/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App';
import { registerServiceWorker } from '@/app/registerServiceWorker';
import { wireApp } from '@/app/wiring';

wireApp();
registerServiceWorker();

const root = document.getElementById('root');
if (!root) throw new Error('Brak elementu #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
