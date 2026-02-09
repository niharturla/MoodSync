
import { LocalTrack, MoodFeatures } from "../types";

class PythonService {
  private pyodide: any = null;
  private isInitialized = false;

  async init() {
    if (this.isInitialized) return;
    try {
      // @ts-ignore
      this.pyodide = await window.loadPyodide();
      
      // Load micropip to install NLTK
      await this.pyodide.loadPackage("micropip");
      const micropip = this.pyodide.pyimport("micropip");
      
      // We install nltk for sentiment analysis
      // Note: spacy is often too large for browser WASM environments, 
      // so we use NLTK + VADER which is the industry standard for lightweight sentiment.
      await micropip.install("nltk");
      
      // Run internal setup for NLTK
      await this.pyodide.runPythonAsync(`
import nltk
nltk.download('vader_lexicon')
from nltk.sentiment.vader import SentimentIntensityAnalyzer
sia = SentimentIntensityAnalyzer()
print("NLTK VADER Engine Ready")
      `);

      this.isInitialized = true;
      console.log("Python NLP Engine Initialized with NLTK");
    } catch (e) {
      console.error("Python initialization failed:", e);
      throw e;
    }
  }

  async recommendTracks(target: MoodFeatures, library: LocalTrack[], rawText: string): Promise<string[]> {
    if (!this.pyodide) await this.init();

    // The logic now combines Gemini's high-level vector with 
    // local NLP sentiment analysis for a "dual-engine" verification.
    const pythonScript = `
import json
import math
from nltk.sentiment.vader import SentimentIntensityAnalyzer

def calculate_similarity(target, track_meta, sentiment_score):
    # Enhanced Euclidean distance with NLP weighting
    # We use the sentiment 'compound' score to nudge valence
    dist = 0
    
    # NLP Calibration: adjust target valence based on sentiment analysis
    # compound is -1 to 1, we normalize it to 0-1
    nlp_valence = (sentiment_score['compound'] + 1) / 2
    
    # Weighted influence: 70% Gemini vector, 30% local NLP sentiment
    calibrated_valence = (target['valence'] * 0.7) + (nlp_valence * 0.3)
    
    # Normalize tempo for distance calculation
    target_tempo_norm = (target['tempo'] - 60) / 120
    track_tempo_norm = 0.5 
    
    dist += (calibrated_valence - track_meta.get('valence', 0.5))**2
    dist += (target['energy'] - track_meta.get('energy', 0.5))**2
    dist += (target['danceability'] - track_meta.get('danceability', 0.5))**2
    dist += (target['acousticness'] - track_meta.get('acousticness', 0.5))**2
    dist += (target_tempo_norm - track_tempo_norm)**2
    
    return math.sqrt(dist)

def rank_library(target_json, library_json, text_input):
    target = json.loads(target_json)
    library = json.loads(library_json)
    
    # Perform NLP sentiment analysis on the raw text
    sia = SentimentIntensityAnalyzer()
    sentiment = sia.polarity_scores(text_input)
    
    results = []
    for track in library:
        # Heuristic: generate deterministic features for the local file
        # In a production app, these would be pre-calculated by a feature extractor
        h = hash(track['title'] + track['artist']) % 100 / 100.0
        mock_meta = {
            'valence': h,
            'energy': (h * 1.5) % 1.0,
            'danceability': (h * 0.7) % 1.0,
            'acousticness': 1.0 - h
        }
        
        score = calculate_similarity(target, mock_meta, sentiment)
        results.append({'id': track['id'], 'score': score})
    
    results.sort(key=lambda x: x['score'])
    return json.dumps([r['id'] for r in results[:15]])

rank_library(target_input, library_input, raw_text)
    `;

    this.pyodide.globals.set("target_input", JSON.stringify(target));
    this.pyodide.globals.set("library_input", JSON.stringify(library));
    this.pyodide.globals.set("raw_text", rawText);

    const resultJson = await this.pyodide.runPythonAsync(pythonScript);
    return JSON.parse(resultJson);
  }
}

export const pythonEngine = new PythonService();
