// Pages that are React components. Every other page is still a PAGES.* function in legacy.js.
import type { ComponentType } from 'react';
import { ToursPage, ToursActions } from './Tours';
import { NewMatchPage } from './NewMatch';
import { MatchDetailPage } from './MatchDetail';
import { GamePage } from './Game';
import { SettingsPage } from './Settings';
import { DashboardPage } from './Dashboard';
import { MatchPage } from './Match';
import { ManualPage } from './Manual';
import { TeamsPage } from './Teams';
import { TeamDetailPage } from './TeamDetail';
import { DetAssetPage } from './DetAsset';
import { OvAssetPage } from './OvAsset';
import { LivePage } from './Live';

export interface ReactPage { Body: ComponentType; Actions?: ComponentType }
export const REACT_PAGES: Record<string, ReactPage> = {
  tours: { Body: ToursPage, Actions: ToursActions },
  newmatch: { Body: NewMatchPage },
  matchdetail: { Body: MatchDetailPage },
  game: { Body: GamePage },
  settings: { Body: SettingsPage },
  dashboard: { Body: DashboardPage },
  match: { Body: MatchPage },
  manual: { Body: ManualPage },
  teams: { Body: TeamsPage },
  teamdetail: { Body: TeamDetailPage },
  detasset: { Body: DetAssetPage },
  ovasset: { Body: OvAssetPage },
  live: { Body: LivePage },
};
export const isReactPage = (p: string) => Object.prototype.hasOwnProperty.call(REACT_PAGES, p);
