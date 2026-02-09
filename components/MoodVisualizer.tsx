
import React from 'react';
import { MoodFeatures } from '../types';
import { MoodVisualizerView } from './MoodVisualizerView';

interface MoodVisualizerProps {
  features: MoodFeatures;
}

export const MoodVisualizer: React.FC<MoodVisualizerProps> = ({ features }) => {
  // Logic: Transform features into radar chart data format
  const data = [
    { subject: 'Valence', A: (features.valence || 0) * 100, fullMark: 100 },
    { subject: 'Energy', A: (features.energy || 0) * 100, fullMark: 100 },
    { subject: 'Dance', A: (features.danceability || 0) * 100, fullMark: 100 },
    { subject: 'Acoustic', A: (features.acousticness || 0) * 100, fullMark: 100 },
    { subject: 'Tempo', A: features.tempo ? Math.min(100, Math.max(0, ((features.tempo - 60) / 120) * 100)) : 0, fullMark: 100 },
  ];

  // Render: Pass calculated data to the View component
  return <MoodVisualizerView data={data} />;
};
