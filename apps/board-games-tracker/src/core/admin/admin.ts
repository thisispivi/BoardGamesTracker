/** Serialized shared game row rendered by the administrator console. */
export type AdminGame = {
  bggId: number;
  bggRating: number | null;
  categories: string[];
  description: string;
  families: string[];
  id: string;
  imageUrl: string | null;
  isExpansion: boolean;
  maxPlayers: number;
  maxPlaytime: number;
  mechanics: string[];
  minPlayers: number;
  minPlaytime: number;
  name: string;
  owners: number;
  yearPublished: number | null;
  weight: number | null;
};

/** One bounded page of shared game records rendered by the administrator console. */
export type AdminGamesPage = {
  games: AdminGame[];
  page: number;
  pages: number;
};

/** One account listed by the administrator console. */
export type AdminUser = {
  banned: boolean;
  createdAt: Date;
  email: string;
  id: string;
  name: string;
  role: string;
};

/** One bounded page of accounts rendered by the administrator console. */
export type AdminUsersPage = {
  page: number;
  pages: number;
  users: AdminUser[];
};

/** Outcome of refreshing one batch of the shared catalog from BoardGameGeek. */
export type CatalogRefreshBatch = {
  failed: number;
  nextCursor: string | null;
  refreshed: number;
  total: number;
};
