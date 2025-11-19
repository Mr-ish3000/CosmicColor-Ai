import React, { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { ThemeInput } from './components/ThemeInput';
import { ImageCard } from './components/ImageCard';
import { EditModal } from './components/EditModal';
import { generateColoringPage } from './services/gemini';
import { GeneratedImage, AppState, ThemeState } from './types';

const MAX_PER_THEME = 10;
const BATCH_SIZE = 5;

const SUGGESTED_THEMES = [
  'Fantasy Creatures',
  'Under the Sea',
  'Space Adventure',
  'Dinosaur World',
  'Magical Castles'
];

export default function App() {
  const [themes, setThemes] = useState<string[]>(['', '', '', '', '']);
  const [appState, setAppState] = useState<AppState>(AppState.SETUP);
  
  // Track progress per theme
  const [themeProgress, setThemeProgress] = useState<ThemeState[]>([
    { name: '', generatedCount: 0 },
    { name: '', generatedCount: 0 },
    { name: '', generatedCount: 0 },
    { name: '', generatedCount: 0 },
    { name: '', generatedCount: 0 }
  ]);

  const [activeThemeIndex, setActiveThemeIndex] = useState<number>(0);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Edit State
  const [editingImage, setEditingImage] = useState<GeneratedImage | null>(null);
  
  // Theme Renaming State
  const [editingThemeIndex, setEditingThemeIndex] = useState<number | null>(null);
  const [tempThemeName, setTempThemeName] = useState("");

  const updateTheme = useCallback((index: number, value: string) => {
    setThemes(prev => {
      const newThemes = [...prev];
      newThemes[index] = value;
      return newThemes;
    });
  }, []);

  const autoFillThemes = useCallback(() => {
    setThemes([...SUGGESTED_THEMES]);
  }, []);

  const startApp = () => {
    // Filter out empty themes if any (though UI disables button, safety check)
    const validThemes = themes.map(t => t.trim()).filter(Boolean);
    if (validThemes.length === 0) return;

    const initialProgress = themes.map(t => ({ name: t, generatedCount: 0 }));
    setThemeProgress(initialProgress);
    setAppState(AppState.GENERATING);
  };

  const handleRenameTheme = (index: number) => {
    if (!tempThemeName.trim()) {
        setEditingThemeIndex(null);
        return;
    }
    
    const oldName = themeProgress[index].name;
    const newName = tempThemeName.trim();

    // Update themes array
    setThemes(prev => {
        const next = [...prev];
        next[index] = newName;
        return next;
    });

    // Update progress tracker
    setThemeProgress(prev => {
        const next = [...prev];
        next[index] = { ...next[index], name: newName };
        return next;
    });

    // Update existing images if any to keep them linked to the theme
    setImages(prev => prev.map(img => 
        img.theme === oldName ? { ...img, theme: newName } : img
    ));

    setEditingThemeIndex(null);
    setError(null); // Clear potential errors from previous theme name
  };

  const generateBatch = useCallback(async () => {
    if (isGenerating) return;
    
    const currentTheme = themeProgress[activeThemeIndex];
    if (!currentTheme) return;

    // Determine how many to generate (cap at MAX_PER_THEME)
    const remaining = MAX_PER_THEME - currentTheme.generatedCount;
    const countToGenerate = Math.min(BATCH_SIZE, remaining);

    if (countToGenerate <= 0) {
        // Only auto-advance if we haven't manually selected a different completed theme
        // logic: if current is done, try find next incomplete
        const nextIncomplete = themeProgress.findIndex((t, i) => i > activeThemeIndex && t.generatedCount < MAX_PER_THEME);
        if (nextIncomplete !== -1) {
           setActiveThemeIndex(nextIncomplete);
        }
        return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      // Create an array of promises to run in parallel (up to batch size)
      const newImages: GeneratedImage[] = [];

      for (let i = 0; i < countToGenerate; i++) {
        const pageNum = currentTheme.generatedCount + i + 1;
        const base64 = await generateColoringPage(currentTheme.name, pageNum);
        newImages.push({
          id: crypto.randomUUID(),
          theme: currentTheme.name,
          base64,
          timestamp: Date.now()
        });
      }

      setImages(prev => [...newImages, ...prev]); // Add new images to top
      
      setThemeProgress(prev => {
        const updated = [...prev];
        updated[activeThemeIndex].generatedCount += countToGenerate;
        return updated;
      });

    } catch (err) {
      setError("Failed to generate batch. Please check your API key quota or try again. If the theme was flagged, try editing the theme name.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  }, [activeThemeIndex, themeProgress, isGenerating]);

  const handleImageUpdate = (newBase64: string) => {
    if (!editingImage) return;

    setImages(prev => prev.map(img => {
      if (img.id === editingImage.id) {
        return { ...img, base64: newBase64, timestamp: Date.now() };
      }
      return img;
    }));
  };

  const downloadThemeBatch = async (themeName: string) => {
    const themeImages = images.filter(img => img.theme === themeName);
    if (themeImages.length === 0) return;

    const zip = new JSZip();
    // Create a folder inside the zip to keep it tidy when extracted
    const folder = zip.folder(themeName);
    
    if (!folder) return;

    themeImages.forEach((img, index) => {
      // base64 data from API does not have the prefix, but check if image.base64 has it
      // Our service returns raw base64. ImageCard adds the prefix for display.
      // So img.base64 is raw base64.
      folder.file(`page-${index + 1}.png`, img.base64, { base64: true });
    });

    try {
      const content = await zip.generateAsync({ type: "blob" });
      const url = window.URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${themeName.replace(/\s+/g, '-').toLowerCase()}-collection.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error creating zip:", err);
      alert("Failed to zip files.");
    }
  };

  const currentThemeObj = themeProgress[activeThemeIndex];
  const isThemeComplete = currentThemeObj?.generatedCount >= MAX_PER_THEME;
  const isAllComplete = themeProgress.every(t => t.generatedCount >= MAX_PER_THEME);

  // Calculate total progress
  const totalGenerated = themeProgress.reduce((acc, curr) => acc + curr.generatedCount, 0);
  const totalRequired = themes.length * MAX_PER_THEME;
  const progressPercentage = (totalGenerated / totalRequired) * 100;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center text-white shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.077-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.04 2.825a15.977 15.977 0 011.183-8.502m-4.5 1.841L3.93 6.06m6.94 5.423a6.002 6.002 0 01-5.94-2.81m0 0L1.5 6m1.496 4.477a5.998 5.998 0 017.754-2.032m0 0l3.827-2.151m-4.885 4.465a5.998 5.998 0 013.153 5.256" />
                </svg>
            </div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight">
              Cosmic<span className="text-indigo-600">Color</span>
            </h1>
          </div>
          {appState !== AppState.SETUP && (
             <div className="text-sm font-bold text-slate-500">
                Total Progress: {totalGenerated} / {totalRequired} Pages
             </div>
          )}
        </div>
        
        {/* Progress Bar */}
        {appState !== AppState.SETUP && (
            <div className="h-1.5 bg-slate-100 w-full">
                <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ease-out"
                    style={{ width: `${progressPercentage}%` }}
                />
            </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-8">
        {appState === AppState.SETUP && (
          <div className="py-12">
            <ThemeInput 
              themes={themes} 
              onUpdateTheme={updateTheme} 
              onStart={startApp}
              onAutoFill={autoFillThemes}
            />
          </div>
        )}

        {appState === AppState.GENERATING && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Sidebar Controls */}
            <div className="lg:col-span-3 space-y-6">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sticky top-24">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Themes</h3>
                    <div className="space-y-3">
                        {themeProgress.map((t, idx) => {
                          const isComplete = t.generatedCount >= MAX_PER_THEME;
                          return (
                            <div 
                                key={idx} 
                                onClick={() => !isGenerating && setActiveThemeIndex(idx)}
                                className={`p-3 rounded-xl border-2 transition-all cursor-pointer relative group ${
                                    idx === activeThemeIndex 
                                        ? 'border-indigo-500 bg-indigo-50 shadow-md' 
                                        : 'border-transparent bg-slate-50 text-slate-400 hover:bg-slate-100'
                                } ${isGenerating ? 'cursor-not-allowed opacity-80' : ''}`}
                            >
                                {editingThemeIndex === idx ? (
                                    <div className="flex items-center gap-2 mb-1" onClick={(e) => e.stopPropagation()}>
                                        <input 
                                            autoFocus
                                            type="text"
                                            value={tempThemeName}
                                            onChange={(e) => setTempThemeName(e.target.value)}
                                            className="flex-1 min-w-0 py-1 px-2 text-sm border border-indigo-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 bg-white"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleRenameTheme(idx);
                                                if (e.key === 'Escape') setEditingThemeIndex(null);
                                            }}
                                        />
                                        <button onClick={() => handleRenameTheme(idx)} className="text-green-600 hover:bg-green-50 p-1 rounded">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                        <button onClick={() => setEditingThemeIndex(null)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                                            </svg>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex justify-between items-center mb-1">
                                        <span className={`font-bold text-sm truncate ${idx === activeThemeIndex ? 'text-indigo-700' : ''}`}>
                                            {idx + 1}. {t.name}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingThemeIndex(idx);
                                                    setTempThemeName(t.name);
                                                }}
                                                className="text-slate-300 hover:text-indigo-600 p-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                                                title="Rename Theme"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                                  <path d="M5.433 13.917l1.262-3.155A4 4 0 017.58 9.42l6.92-6.918a2.121 2.121 0 013 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 01-.65-.65z" />
                                                  <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0010 3H4.75A2.75 2.75 0 002 5.75v9.5A2.75 2.75 0 004.75 18h9.5A2.75 2.75 0 0017 15.25V10a.75.75 0 00-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5z" />
                                                </svg>
                                            </button>
                                            {isComplete && (
                                                <span className="text-green-500 bg-green-100 p-1 rounded-full ml-1">
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                                <div className="w-full bg-white rounded-full h-1.5">
                                    <div 
                                        className={`h-1.5 rounded-full ${idx === activeThemeIndex ? 'bg-indigo-500' : 'bg-slate-300'}`} 
                                        style={{ width: `${(t.generatedCount / MAX_PER_THEME) * 100}%`}} 
                                    />
                                </div>
                                <div className="text-xs text-right mt-1 opacity-70 flex justify-between items-center">
                                    <span>{isComplete ? 'Completed' : 'In Progress'}</span>
                                    <span>{t.generatedCount}/{MAX_PER_THEME}</span>
                                </div>
                                
                                {/* Download Button for Completed Theme */}
                                {isComplete && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      downloadThemeBatch(t.name);
                                    }}
                                    className="mt-2 w-full py-1.5 bg-white border border-indigo-200 text-indigo-600 text-xs font-bold rounded-lg hover:bg-indigo-600 hover:text-white transition-colors flex items-center justify-center gap-1"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                                    </svg>
                                    Download Collection
                                  </button>
                                )}
                            </div>
                          );
                        })}
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100">
                        {isAllComplete ? (
                            <div className="text-center p-4 bg-green-50 rounded-xl text-green-700 font-bold border border-green-100 shadow-sm">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto mb-2 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                All 50 Pages Generated!
                            </div>
                        ) : (
                            <>
                                <div className="mb-4">
                                    <h4 className="text-sm font-bold text-slate-700 mb-1">Current Task</h4>
                                    <p className="text-sm text-slate-500">
                                        Generating <span className="font-bold text-indigo-600">{currentThemeObj?.name}</span>
                                    </p>
                                </div>

                                {error && (
                                    <div className="mb-4 p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100">
                                        {error}
                                    </div>
                                )}

                                <button
                                    onClick={generateBatch}
                                    disabled={isGenerating || isThemeComplete}
                                    className={`w-full py-3 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 ${
                                        isGenerating
                                            ? 'bg-slate-100 text-slate-400 cursor-wait'
                                            : isThemeComplete
                                                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                                : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-indigo-200'
                                    }`}
                                >
                                    {isGenerating ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Creating...
                                        </>
                                    ) : isThemeComplete ? (
                                        <>
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                          </svg>
                                          Theme Complete
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                            Generate Batch (5)
                                        </>
                                    )}
                                </button>
                                
                                {isThemeComplete && !isAllComplete && (
                                    <p className="text-xs text-center text-slate-400 mt-2">
                                      Select another theme from the list above.
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Gallery Area */}
            <div className="lg:col-span-9">
                {images.length === 0 ? (
                    <div className="h-96 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                        <svg className="w-16 h-16 mb-4 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <p className="font-semibold">No pages generated yet.</p>
                        <p className="text-sm mt-1">Select a theme and click "Generate Batch" to start.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                        {images.map((img) => (
                            <ImageCard 
                                key={img.id} 
                                image={img} 
                                onEdit={setEditingImage}
                            />
                        ))}
                    </div>
                )}
            </div>
          </div>
        )}

        {/* Modals */}
        {editingImage && (
            <EditModal 
                image={editingImage} 
                onClose={() => setEditingImage(null)} 
                onSave={handleImageUpdate}
            />
        )}
      </main>
    </div>
  );
}