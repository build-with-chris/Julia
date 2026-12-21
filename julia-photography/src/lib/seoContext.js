import { createContext } from 'react';

/**
 * Nur beim Vorrendern gesetzt: eine Funktion, die die SEO-Angaben der
 * gerenderten Seite entgegennimmt. Im Browser ist der Wert null.
 */
export const SeoCollectorContext = createContext(null);
