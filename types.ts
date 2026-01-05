
export interface Subtitle {
  id: string;
  start: number; // In seconds
  end: number;   // In seconds
  text: string;
}

export type AppStep = 'UPLOAD' | 'TRANSCRIBING' | 'EDIT' | 'EXPORT';

export interface VideoState {
  file: File | null;
  url: string | null;
  audioBlob: Blob | null;
  subtitles: Subtitle[];
  exporting: boolean;
  exportUrl: string | null;
}
