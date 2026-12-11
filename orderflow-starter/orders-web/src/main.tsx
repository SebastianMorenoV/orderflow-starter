/**
 * Composition root: único lugar que conoce todas las capas.
 * Ensambla adaptadores de infraestructura → casos de uso (application) → UI (presentation).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './presentation/styles/index.css';
import { createQueryClient, RepositoriesProvider } from './application';
import { createHttpRepositories } from './infrastructure';
import { App } from './presentation/app';

const repositories = createHttpRepositories();
const queryClient = createQueryClient();

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró #root');

createRoot(root).render(
  <StrictMode>
    <RepositoriesProvider repositories={repositories}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </RepositoriesProvider>
  </StrictMode>,
);
