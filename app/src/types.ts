export type Setting = { key: string; label: string; options: { value: string; label: string }[] };
export type GameInfo = { id: string; name: string; min: number; max: number; settings: Setting[]; teams?: boolean };
export type Player = { id: string; name: string; connected: boolean; ready?: boolean; team?: number | null };
export type Seat = { id: string; count: number; out?: boolean; place?: number };
export type RoomState = {
  code: string; game: string; gameName: string; hostId: string; settings: Record<string, string>;
  phase: 'lobby' | 'playing' | 'over'; players: Player[]; spectators?: { id: string; name: string }[];
  you: { id: string; spectator?: boolean; join?: 'now' | 'full' | 'queue' | 'queued' | 'wait' | null }; g: any;
};
