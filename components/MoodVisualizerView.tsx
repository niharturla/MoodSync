
import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface MoodVisualizerViewProps {
  data: Array<{
    subject: string;
    A: number;
    fullMark: number;
  }>;
}

export const MoodVisualizerView: React.FC<MoodVisualizerViewProps> = ({ data }) => {
  return (
    <div className="w-full h-64 bg-zinc-900/50 rounded-3xl border border-zinc-800 p-4 flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#3f3f46" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#a1a1aa', fontSize: 12 }} />
          <Radar
            name="Mood"
            dataKey="A"
            stroke="#3b82f6" // Changed to blue to match the new local player theme
            fill="#3b82f6"
            fillOpacity={0.6}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
