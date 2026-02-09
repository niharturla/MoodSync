
import React, { useState, useEffect, useRef } from 'react';
import { gemini } from './services/geminiService';
import { pythonEngine } from './services/pythonService';
import { LocalTrack, MoodFeatures } from './types';
import { MOOD_PRESETS } from './constants';
import { MoodVisualizer } from './components/MoodVisualizer';
import { 
  Play, 
  Pause, 
  RefreshCw, 
  Search, 
  Music, 
  Upload,
  Sparkles,
  Zap,
  Volume2,
  ShieldCheck,
  Disc,
  SkipForward,
  SkipBack,
  X,
  Plus,
  Trash2,
  FileMusic,
  Terminal,
  BrainCircuit
} from 'lucide-react';

const App: React.FC = () => {
  const [isGeminiReady, setIsGeminiReady] = useState<boolean>(false);
  const [isPythonReady, setIsPythonReady] = useState<boolean>(false);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [library, setLibrary] = useState<LocalTrack[]>([]);
  const [moodData, setMoodData] = useState<{ features: MoodFeatures; description: string } | null>(null);
  const [activeTrack, setActiveTrack] = useState<LocalTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState<LocalTrack[]>([]);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const init = async () => {
      // Check Gemini
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setIsGeminiReady(hasKey);
      } else {
        setIsGeminiReady(true);
      }

      // Initialize Python
      try {
        await pythonEngine.init();
        setIsPythonReady(true);
      } catch (e) {
        console.error("Python init failed", e);
      }
    };
    init();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newTracks: LocalTrack[] = Array.from(files).map(file => {
      const name = file.name.replace(/\.[^/.]+$/, "");
      const parts = name.split(" - ");
      const artist = parts.length > 1 ? parts[0] : "Unknown Artist";
      const title = parts.length > 1 ? parts[1] : parts[0];

      return {
        id: Math.random().toString(36).substr(2, 9),
        title,
        artist,
        fileName: file.name,
        blobUrl: URL.createObjectURL(file)
      };
    });

    setLibrary(prev => [...prev, ...newTracks]);
  };

  const removeTrack = (id: string) => {
    setLibrary(prev => prev.filter(t => t.id !== id));
    if (activeTrack?.id === id) setActiveTrack(null);
  };

  const executeMoodSync = async (specificMood?: string) => {
    const moodToUse = specificMood || inputVal;
    if (!moodToUse.trim() || library.length === 0) return;
    setIsLoading(true);
    setError(null);

    try {
      // Step 1: Gemini translates text to emotional vector (The Encoder)
      const vectorResult = await gemini.vectorizeMood(moodToUse);
      setMoodData(vectorResult);

      // Step 2: Python Engine matches vector using NLTK Sentiment Analysis (The Engine)
      const matchedIds = await pythonEngine.recommendTracks(vectorResult.features, library, moodToUse);
      
      const matchedTracks = matchedIds
        .map(id => library.find(t => t.id === id))
        .filter((t): t is LocalTrack => !!t);
      
      setQueue(matchedTracks);
      if (matchedTracks.length > 0) {
        setActiveTrack(matchedTracks[0]);
        setIsPlaying(true);
      }
    } catch (err) {
      setError("Sync failed. Check API key, internet connection, and local library.");
    } finally {
      setIsLoading(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const playNext = () => {
    const currentIndex = queue.findIndex(t => t.id === activeTrack?.id);
    if (currentIndex !== -1 && currentIndex < queue.length - 1) {
      setActiveTrack(queue[currentIndex + 1]);
      setIsPlaying(true);
    }
  };

  const playPrev = () => {
    const currentIndex = queue.findIndex(t => t.id === activeTrack?.id);
    if (currentIndex > 0) {
      setActiveTrack(queue[currentIndex - 1]);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (activeTrack && audioRef.current) {
      audioRef.current.src = activeTrack.blobUrl;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback error", e));
      }
    }
  }, [activeTrack]);

  if (!isGeminiReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-zinc-950 text-white font-inter">
        <div className="w-full max-w-md text-center space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="inline-flex items-center justify-center p-8 bg-zinc-900 border border-zinc-800 rounded-[3rem] shadow-2xl relative">
             <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-10"></div>
             <ShieldCheck className="w-20 h-20 text-blue-500 relative z-10" />
          </div>
          <h1 className="text-4xl font-outfit font-extrabold tracking-tight">MoodSync AI</h1>
          <p className="text-zinc-500">Local Privacy. Neural Precision.</p>
          <button 
            onClick={() => window.aistudio.openSelectKey().then(() => setIsGeminiReady(true))}
            className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl"
          >
            Authenticate Gemini
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100 font-inter overflow-hidden">
      <audio 
        ref={audioRef} 
        onEnded={playNext} 
        onPlay={() => setIsPlaying(true)} 
        onPause={() => setIsPlaying(false)} 
      />

      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-96 glass border-r border-zinc-800/50 p-8 z-20">
        <div className="flex items-center gap-3 mb-10">
          <div className="p-2 bg-blue-600 rounded-xl shadow-lg">
            <Disc className="w-6 h-6 text-white animate-spin-slow" />
          </div>
          <span className="font-outfit font-extrabold text-2xl tracking-tighter">MoodSync <span className="text-blue-500 text-sm ml-1 font-mono"></span></span>
        </div>

        <div className="space-y-6 flex-grow overflow-hidden flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-black">Local Vault</h3>
            <label className="cursor-pointer p-2 bg-zinc-900 border border-zinc-800 rounded-xl hover:bg-zinc-800 transition-all">
              <Plus className="w-4 h-4 text-blue-500" />
              <input type="file" multiple accept="audio/*" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
          
          <div className="flex-grow overflow-y-auto space-y-2 pr-2 custom-scrollbar">
            {library.map(track => (
              <div 
                key={track.id}
                className={`group flex items-center gap-4 p-3 rounded-2xl transition-all border ${activeTrack?.id === track.id ? 'bg-blue-500/10 border-blue-500/30' : 'bg-zinc-900/30 border-transparent hover:border-zinc-800'}`}
                onClick={() => { setActiveTrack(track); setIsPlaying(true); }}
              >
                <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileMusic className={`w-5 h-5 ${activeTrack?.id === track.id ? 'text-blue-500' : 'text-zinc-600'}`} />
                </div>
                <div className="flex-grow overflow-hidden">
                  <p className="text-sm font-bold truncate text-zinc-300">{track.title}</p>
                  <p className="text-[10px] text-zinc-500 truncate">{track.artist}</p>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); removeTrack(track.id); }}
                  className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-500 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {library.length === 0 && (
              <div className="py-12 flex flex-col items-center text-center space-y-4 opacity-30">
                <Upload className="w-12 h-12" />
                <p className="text-xs font-medium">Upload MP3s to start</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-auto space-y-4 pt-6 border-t border-zinc-900">
           <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all ${isPythonReady ? 'bg-blue-500/5 border-blue-500/20' : 'bg-yellow-500/5 border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.1)]'}`}>
              {isPythonReady ? <BrainCircuit className="w-4 h-4 text-blue-500" /> : <Terminal className="w-4 h-4 text-yellow-500 animate-pulse" />}
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">
                {isPythonReady ? 'Python NLTK Core Active' : 'Loading NLP Libraries...'}
              </p>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow flex flex-col h-screen relative">
        <div className="flex-grow overflow-y-auto p-6 lg:p-12 pb-48">
          <div className="max-w-4xl mx-auto space-y-12">
            <div className="space-y-8">
              <div className="space-y-2">
                 <h3 className="text-5xl lg:text-6xl font-outfit font-extrabold tracking-tighter leading-tight">What's on your mind?</h3>
              </div>
              
              <div className="relative group max-w-2xl">
                <div className="absolute -inset-1 bg-blue-500/20 rounded-3xl blur opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                <input 
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Describe your current vibe (e.g. Rainy day introspection)..."
                  className="relative w-full bg-zinc-900/80 border border-zinc-800 rounded-3xl py-7 pl-9 pr-20 text-xl font-medium focus:outline-none focus:border-blue-500/50 transition-all shadow-2xl placeholder:text-zinc-700"
                  onKeyDown={(e) => e.key === 'Enter' && executeMoodSync()}
                />
                <button 
                  onClick={() => executeMoodSync()}
                  disabled={isLoading || !isPythonReady || library.length === 0}
                  className="absolute right-5 top-5 bottom-5 w-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white disabled:bg-zinc-800 disabled:opacity-50 shadow-lg active:scale-95 transition-all"
                >
                  {isLoading ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {MOOD_PRESETS.map((p) => (
                  <button 
                    key={p.label}
                    onClick={() => { setInputVal(p.description); executeMoodSync(p.description); }}
                    className="px-6 py-3 bg-zinc-900/30 border border-zinc-800 hover:border-blue-500/30 rounded-2xl text-xs font-bold flex items-center gap-3 transition-all hover:bg-zinc-800 hover:scale-[1.02]"
                  >
                    <span className="text-lg">{p.emoji}</span>
                    <span className="text-zinc-400">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-3xl text-red-400 text-sm flex items-center gap-4 animate-in shake">
                <Zap className="w-5 h-5 flex-shrink-0" />
                <p className="font-bold">{error}</p>
              </div>
            )}

            {moodData && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                <div className="lg:col-span-2 space-y-6">
                  <div className="p-10 glass border border-zinc-800 rounded-[3rem] space-y-4 shadow-2xl relative overflow-hidden">
                    <h3 className="font-outfit font-black text-blue-500 text-[10px] uppercase tracking-[0.3em]">Emotional Encoding</h3>
                    <p className="text-2xl font-light text-zinc-100 leading-snug">"{moodData.description}"</p>
                  </div>
                  <MoodVisualizer features={moodData.features} />
                </div>

                <div className="lg:col-span-3 space-y-6">
                  <div className="flex items-center justify-betweeLoading NLP Libraries...n">
                    <h3 className="font-outfit font-black text-2xl tracking-tighter">Python Recommendations</h3>
                    <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded-full border border-zinc-800">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">NLP Calibrated</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {queue.map((track, idx) => (
                      <div 
                        key={track.id} 
                        className={`group flex items-center gap-6 p-5 bg-zinc-900/20 hover:bg-zinc-900/60 border border-zinc-800/40 rounded-[2rem] transition-all cursor-pointer ${activeTrack?.id === track.id ? 'border-blue-500/40 bg-zinc-900/80 shadow-[0_10px_30px_rgba(0,0,0,0.5)]' : ''}`}
                        onClick={() => { setActiveTrack(track); setIsPlaying(true); }}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${activeTrack?.id === track.id ? 'bg-blue-600 scale-110' : 'bg-zinc-800'}`}>
                          {activeTrack?.id === track.id && isPlaying ? <Pause className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 fill-white text-white" />}
                        </div>
                        <div className="flex-grow overflow-hidden">
                          <h4 className="font-bold text-lg truncate text-zinc-200 group-hover:text-blue-400 transition-colors">{track.title}</h4>
                          <p className="text-[10px] text-zinc-600 truncate font-black uppercase tracking-widest">{track.artist}</p>
                        </div>
                        <span className="text-[10px] font-bold text-zinc-700 whitespace-nowrap">Match Score Rank #{idx + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {!moodData && !isLoading && library.length > 0 && (
              <div className="py-32 flex flex-col items-center text-center space-y-6 opacity-20">
                <div className="p-10 bg-zinc-900 rounded-[3rem] border border-zinc-800 shadow-inner">
                  <Music className="w-16 h-16 text-zinc-600" />
                </div>
                <p className="text-xl font-light max-w-sm mx-auto">Sync your emotional state to reveal the soundscape hidden in your vault.</p>
              </div>
            )}
          </div>
        </div>

        {/* Global Local Player Control Bar */}
        {activeTrack && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-[90%] lg:w-[900px] z-50 animate-in slide-in-from-bottom-12 duration-700">
            <div className="bg-zinc-900 border border-zinc-800/80 rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden glass ring-1 ring-white/5 p-6 flex flex-col lg:flex-row items-center justify-between">
              <div className="flex items-center gap-6 lg:w-[300px]">
                 <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-2xl relative overflow-hidden group">
                   <div className={`absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity ${isPlaying ? 'animate-pulse' : ''}`}></div>
                   <Disc className={`w-8 h-8 text-white relative z-10 ${isPlaying ? 'animate-spin-slow' : ''}`} />
                 </div>
                 <div className="overflow-hidden">
                   <p className="text-lg font-bold truncate text-white leading-tight">{activeTrack.title}</p>
                   <p className="text-[10px] text-zinc-500 truncate font-black uppercase tracking-widest mt-1">{activeTrack.artist}</p>
                 </div>
              </div>

              <div className="flex items-center gap-8 py-6 lg:py-0">
                 <button onClick={playPrev} className="p-3 text-zinc-500 hover:text-white hover:scale-110 transition-all"><SkipBack className="w-7 h-7" /></button>
                 <button 
                   onClick={togglePlay} 
                   className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-black shadow-xl hover:scale-105 active:scale-95 transition-all"
                 >
                   {isPlaying ? <Pause className="w-8 h-8 fill-black" /> : <Play className="w-8 h-8 fill-black ml-1" />}
                 </button>
                 <button onClick={playNext} className="p-3 text-zinc-500 hover:text-white hover:scale-110 transition-all"><SkipForward className="w-7 h-7" /></button>
              </div>

              <div className="hidden lg:flex items-center gap-4 w-[200px] justify-end">
                 <button onClick={() => setActiveTrack(null)} className="p-3 text-zinc-700 hover:text-red-500 transition-colors">
                   <X className="w-5 h-5" />
                 </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
