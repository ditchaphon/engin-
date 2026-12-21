// Pages that are React components. Every other page is still a PAGES.* function in legacy.js.
import type { ComponentType } from 'react';
import { ToursPage, ToursActions } from './Tours';
import { NewMatchPage } from './NewMatch';

export interface ReactPage { Body: ComponentType; Actions?: ComponentType }
export const REACT_PAGES: Record<string, ReactPage> = {
  tours: { Body: ToursPage, Actions: ToursActions },
  newmatch: { Body: NewMatchPage },
};
export const isReactPage = (p: string) => Object.prototype.hasOwnProperty.call(REACT_PAGES, p);
