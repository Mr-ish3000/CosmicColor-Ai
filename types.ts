export interface GeneratedImage {
  id: string;
  theme: string;
  base64: string;
  timestamp: number;
}

export interface ThemeState {
  name: string;
  generatedCount: number;
}

export enum AppState {
  SETUP = 'SETUP',
  GENERATING = 'GENERATING',
  COMPLETED = 'COMPLETED'
}
