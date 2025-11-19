import React from 'react';

interface ThemeInputProps {
  themes: string[];
  onUpdateTheme: (index: number, value: string) => void;
  onStart: () => void;
  onAutoFill?: () => void;
}

export const ThemeInput: React.FC<ThemeInputProps> = ({ themes, onUpdateTheme, onStart, onAutoFill }) => {
  const isReady = themes.every(t => t.trim().length > 0);

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 mb-2">Plan Your Coloring Book</h2>
          <p className="text-slate-500">Enter 5 distinct themes. We will generate 10 pages for each.</p>
        </div>
        {onAutoFill && (
          <button
            onClick={onAutoFill}
            className="text-sm flex items-center gap-1 text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg hover:bg-indigo-100 transition-colors font-bold"
            title="Fill with suggested themes"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M13.5 4.938a7 7 0 11-9.006 1.737c.202-.257.59-.218.797.096a5.002 5.002 0 007.827 7 7 0 00-7.827-7 7 0 00-7.827 7c-.207.314-.595.353-.797.096A7.001 7.001 0 0113.5 4.938zM14 12a2 2 0 110-4 2 2 0 010 4z" clipRule="evenodd" />
              <path d="M5 7a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" />
            </svg>
            Auto-Fill
          </button>
        )}
      </div>

      <div className="space-y-4">
        {themes.map((theme, index) => (
          <div key={`theme-input-${index}`} className="flex items-center group">
            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold mr-4 group-focus-within:bg-indigo-600 group-focus-within:text-white transition-colors flex-shrink-0">
              {index + 1}
            </span>
            <input
              type="text"
              name={`theme-${index}`}
              value={theme}
              onChange={(e) => onUpdateTheme(index, e.target.value)}
              placeholder={`Enter Theme ${index + 1} (e.g., Space Astronauts)`}
              className="flex-1 p-4 border-2 border-slate-600 rounded-xl focus:border-indigo-500 focus:ring-0 outline-none transition-all text-lg font-medium text-white placeholder-slate-400 bg-slate-800 caret-white"
              autoComplete="off"
            />
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <button
          onClick={onStart}
          disabled={!isReady}
          className={`px-10 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 active:scale-95 ${
            isReady
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          Start Creating Book
        </button>
      </div>
    </div>
  );
};