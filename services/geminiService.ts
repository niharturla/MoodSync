
import { GoogleGenAI, Type } from "@google/genai";
import { MoodFeatures } from "../types";

export class GeminiService {
  async vectorizeMood(mood: string): Promise<{ features: MoodFeatures; description: string }> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Mood Context: "${mood}"`,
        config: {
          systemInstruction: `You are an Emotional-to-Musical Encoder. 
          Analyze the input mood and convert it into a set of 5 standard musical dimensions.
          - valence (0-1)
          - energy (0-1)
          - danceability (0-1)
          - acousticness (0-1)
          - tempo (60-180 BPM)
          Also provide a poetic description of this specific emotional soundscape.
          Return ONLY JSON.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              valence: { type: Type.NUMBER },
              energy: { type: Type.NUMBER },
              danceability: { type: Type.NUMBER },
              acousticness: { type: Type.NUMBER },
              tempo: { type: Type.NUMBER },
              description: { type: Type.STRING }
            },
            required: ["valence", "energy", "danceability", "acousticness", "tempo", "description"]
          }
        }
      });

      const text = response.text?.trim();
      if (!text) throw new Error("Empty AI response");
      const result = JSON.parse(text);

      return {
        features: {
          valence: result.valence,
          energy: result.energy,
          danceability: result.danceability,
          acousticness: result.acousticness,
          tempo: result.tempo
        },
        description: result.description
      };
    } catch (error: any) {
      console.error("Gemini Vectorization Error:", error);
      throw error;
    }
  }
}

export const gemini = new GeminiService();
