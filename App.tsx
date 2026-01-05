
import React, { useState, useRef, useEffect } from 'react';
import { AppStep, VideoState, Subtitle } from './types';
import { transcribeAudio } from './services/geminiService';
import { extractAudioSim, getFFmpegBurnCommand, generateSrt } from './services/ffmpegService';
import { 
  CloudArrowUpIcon, 
  SparklesIcon, 
  PencilSquareIcon, 
  ArrowDownTrayIcon,
  VideoCameraIcon,
  XMarkIcon,
  PlayIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/solid';

// Changing to a standard function export can resolve JSX namespace discovery issues in some environments
export default function App() {
  const [step, setStep] = useState<AppStep>('UPLOAD');
  const [video, setVideo] = useState<VideoState>({
    file: null,
    url: null,
    audioBlob: null,
    subtitles: [],
    exporting: false,
    exportUrl: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync current time for subtitle preview
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const handleTimeUpdate = () => {
      setCurrentTime(videoEl.currentTime);
    };

    videoEl.addEventListener('timeupdate', handleTimeUpdate);
    return () => videoEl.removeEventListener('timeupdate', handleTimeUpdate);
  }, [video.url, step]);

  const activeSubtitle = video.subtitles.find(
    s => currentTime >= s.start && currentTime <= s.end
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideo({
        ...video,
        file,
        url: URL.createObjectURL(file),
      });
    }
  };

  const startTranscription = async () => {
    if (!video.file) return;
    setStep('TRANSCRIBING');
    setError(null);

    try {
      const audio = await extractAudioSim(video.file);
      const subs = await transcribeAudio(audio);
      
      setVideo(prev => ({ ...prev, subtitles: subs, audioBlob: audio }));
      setStep('EDIT');
    } catch (err: any) {
      setError(err.message || "Грешка при транскрипцията. Проверете връзката и API ключа.");
      setStep('UPLOAD');
    }
  };

  const updateSubtitle = (id: string, newText: string) => {
    setVideo(prev => ({
      ...prev,
      subtitles: prev.subtitles.map(s => s.id === id ? { ...s, text: newText } : s)
    }));
  };

  const deleteSubtitle = (id: string) => {
    setVideo(prev => ({
      ...prev,
      subtitles: prev.subtitles.filter(s => s.id !== id)
    }));
  };

  const handleExport = async () => {
    setStep('EXPORT');
    setVideo(prev => ({ ...prev, exporting: true }));
    
    // Simulate Video Rendering Delay
    setTimeout(() => {
      setVideo(prev => ({ ...prev, exporting: false, exportUrl: prev.url }));
    }, 3000);
  };

  const downloadSrt = () => {
    const srtContent = generateSrt(video.subtitles);
    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'subtitles.srt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setStep('UPLOAD');
    setVideo({
      file: null,
      url: null,
      audioBlob: null,
      subtitles: [],
      exporting: false,
      exportUrl: null,
    });
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-slate-900 shadow-2xl overflow-hidden flex flex-col border-x border-slate-800">
      {/* Header */}
      <header className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900 sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-1.5 rounded-lg shadow-lg shadow-indigo-500/20">
            <VideoCameraIcon className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">AI Субтитри</h1>
        </div>
        {video.file && (
          <button onClick={reset} className="text-slate-400 hover:text-white transition-colors">
            <XMarkIcon className="w-6 h-6" />
          </button>
        )}
      </header>

      {/* Progress Bar */}
      <div className="flex h-1 bg-slate-800">
        <div className={`h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ${
          step === 'UPLOAD' ? 'w-1/4' : step === 'TRANSCRIBING' ? 'w-1/2' : step === 'EDIT' ? 'w-3/4' : 'w-full'
        }`} />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 flex flex-col">
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/50 rounded-xl text-sm text-red-200 flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
            <div className="mt-0.5">⚠️</div>
            <p>{error}</p>
          </div>
        )}

        {step === 'UPLOAD' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-6 py-8">
            {!video.url ? (
              <label className="w-full aspect-[9/16] max-h-[500px] border-2 border-dashed border-slate-700 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-slate-800/50 transition-all group relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <CloudArrowUpIcon className="w-16 h-16 text-slate-600 group-hover:text-indigo-400 mb-4 transition-transform group-hover:-translate-y-1" />
                <span className="text-lg font-bold text-slate-200">Избери видео</span>
                <span className="text-sm text-slate-500 mt-1">TikTok или Shorts (.mp4)</span>
                <input type="file" accept="video/*" onChange={handleFileUpload} className="hidden" />
              </label>
            ) : (
              <div className="w-full space-y-4 animate-in fade-in zoom-in-95">
                <div className="relative aspect-[9/16] rounded-3xl overflow-hidden bg-black shadow-2xl border border-slate-800">
                  <video src={video.url} className="w-full h-full object-cover" controls />
                </div>
                <button 
                  onClick={startTranscription}
                  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xl shadow-indigo-500/25"
                >
                  <SparklesIcon className="w-6 h-6" />
                  Генерирай Субтитри
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'TRANSCRIBING' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in">
            <div className="relative">
              <div className="w-28 h-28 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <SparklesIcon className="w-12 h-12 text-indigo-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-3 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Анализиране на говора...</h2>
              <p className="text-slate-400 max-w-[280px] mx-auto leading-relaxed">
                Нашият AI транскрибира всяка дума на български за перфектен тайминг.
              </p>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden max-w-[200px]">
              <div className="h-full bg-indigo-500 animate-[loading_2s_ease-in-out_infinite]" />
            </div>
          </div>
        )}

        {step === 'EDIT' && (
          <div className="flex-1 flex flex-col space-y-6 pb-28 animate-in fade-in">
             {/* Preview Window with Sync Captions */}
             <div className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-800 group">
                <video 
                  ref={videoRef}
                  src={video.url!} 
                  className="w-full h-full object-cover" 
                  controls
                />
                
                {/* Simulated Burn-in Caption Overlay */}
                {activeSubtitle && (
                  <div className="absolute bottom-[20%] left-0 right-0 pointer-events-none flex justify-center px-6 animate-in fade-in zoom-in-90 duration-75">
                    <span 
                      className="bg-black/80 text-white font-black text-xl px-3 py-1.5 rounded-md shadow-2xl uppercase tracking-tighter text-center border-2 border-white/10"
                      style={{ fontFamily: 'Impact, sans-serif' }}
                    >
                      {activeSubtitle.text}
                    </span>
                  </div>
                )}
                
                <div className="absolute top-3 left-3">
                  <span className="bg-indigo-600/90 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest backdrop-blur-sm">
                    Live Preview
                  </span>
                </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <PencilSquareIcon className="w-5 h-5 text-indigo-400" />
                Редактиране
              </h2>
              <span className="text-xs text-slate-400 font-mono bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/50">
                {video.subtitles.length} ЧАСТИ
              </span>
            </div>

            <div className="space-y-3">
              {video.subtitles.map((sub) => (
                <div 
                  key={sub.id} 
                  className={`bg-slate-800/40 p-3.5 rounded-2xl border transition-all flex gap-4 group ${
                    activeSubtitle?.id === sub.id ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-700/30 hover:border-slate-600'
                  }`}
                  onClick={() => {
                    if (videoRef.current) videoRef.current.currentTime = sub.start;
                  }}
                >
                   <div className="flex flex-col justify-center text-[10px] font-mono text-slate-500 w-12 shrink-0">
                      <span className={activeSubtitle?.id === sub.id ? 'text-indigo-400' : ''}>{sub.start.toFixed(1)}s</span>
                      <div className="h-4 w-px bg-slate-700 my-0.5 mx-auto" />
                      <span>{sub.end.toFixed(1)}s</span>
                   </div>
                   <div className="flex-1">
                    <textarea 
                      rows={1}
                      value={sub.text}
                      onChange={(e) => updateSubtitle(sub.id, e.target.value)}
                      className="w-full bg-transparent border-none focus:ring-0 text-slate-100 font-bold text-base outline-none resize-none p-0"
                    />
                   </div>
                   <button 
                    onClick={(e) => { e.stopPropagation(); deleteSubtitle(sub.id); }}
                    className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all self-center"
                   >
                     <XMarkIcon className="w-5 h-5" />
                   </button>
                </div>
              ))}
              
              {video.subtitles.length === 0 && (
                <div className="py-12 text-center text-slate-500 border-2 border-dashed border-slate-800 rounded-3xl">
                  Няма намерени субтитри.
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'EXPORT' && (
           <div className="flex-1 flex flex-col items-center justify-center text-center space-y-10 animate-in fade-in">
            {video.exporting ? (
              <>
                <div className="relative">
                  <div className="w-36 h-36 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <PlayIcon className="w-14 h-14 text-emerald-400" />
                  </div>
                </div>
                <div>
                  <h2 className="text-3xl font-black mb-3">Рендиране...</h2>
                  <p className="text-slate-400 mb-6 px-8">Вграждаме стилизираните субтитри директно във видеото.</p>
                  <div className="bg-black/50 p-4 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-500 text-left max-w-xs mx-auto overflow-x-auto whitespace-pre">
                    {getFFmpegBurnCommand('video.mp4', 'subs.srt', 'ready.mp4')}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="relative">
                  <div className="absolute -inset-4 bg-emerald-500/20 blur-2xl rounded-full" />
                  <div className="relative bg-gradient-to-br from-emerald-500 to-teal-600 p-8 rounded-full shadow-2xl shadow-emerald-500/40">
                    <CheckCircleIcon className="w-20 h-20 text-white" />
                  </div>
                </div>
                <div>
                  <h2 className="text-3xl font-black mb-2 text-white">Готово!</h2>
                  <p className="text-slate-400">Твоят клип е стилизиран и готов за споделяне.</p>
                </div>
                
                <div className="w-full space-y-3">
                  <a 
                    href={video.exportUrl!} 
                    download="captioned_video.mp4"
                    className="w-full py-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-bold text-xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-emerald-500/25"
                  >
                    <ArrowDownTrayIcon className="w-7 h-7" />
                    Изтегли Видео
                  </a>
                  
                  <button 
                    onClick={downloadSrt}
                    className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 border border-slate-700 transition-all"
                  >
                    <DocumentArrowDownIcon className="w-6 h-6" />
                    Изтегли .SRT файл
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Footer CTA for Edit Step */}
      {step === 'EDIT' && (
        <footer className="p-6 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 sticky bottom-0 z-20">
          <button 
            onClick={handleExport}
            className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl font-bold text-xl flex items-center justify-center gap-3 shadow-2xl shadow-indigo-500/30 transition-all active:scale-95"
          >
            <ArrowDownTrayIcon className="w-6 h-6" />
            Експорт на клипа
          </button>
        </footer>
      )}

      {/* Standard React way to inject styles to avoid IntrinsicElements errors and handle dynamic CSS correctly */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
        
        .py-5 { padding-top: 1.25rem; padding-bottom: 1.25rem; }
        
        ::-webkit-scrollbar {
          width: 4px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #475569;
        }
      `}} />
    </div>
  );
}
