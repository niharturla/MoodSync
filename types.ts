
export interface LocalTrack {
  id: string;
  title: string;
  artist: string;
  blobUrl: string;
  fileName: string;
  duration?: number;
}

// Added MoodFeatures interface to fix the import error in MoodVisualizer.tsx
export interface MoodFeatures {
  valence: number;
  energy: number;
  danceability: number;
  acousticness: number;
  tempo: number;
}

export interface MoodMatchResult extends MoodFeatures {
  description: string;
  matchedTrackIds: string[];
}

export interface MoodPreset {
  emoji: string;
  label: string;
  description: string;
}
