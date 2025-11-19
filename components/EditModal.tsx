import React, { useState } from 'react';
import { GeneratedImage } from '../types';
import { editColoringPage } from '../services/gemini';

interface EditModalProps {
  image: GeneratedImage;
  onClose: () => void;
  onSave: (newBase64: string) => void;
}

export const EditModal: React.FC<EditModalProps> = ({ image, onClose, onSave }) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEdit = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);

    try {
      const newBase64 = await editColoringPage(image.base64, prompt);
      onSave(newBase64);
      onClose();
    } catch (err) {
      console.error(err);
      setError("Failed to edit image. Please try a different prompt.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-indigo-600">
              <path d="M15.98 1.804a1 1 0 00-1.96 0l-.24 1.192a1 1 0 01-.784.785l-1.192.238a1 1 0 000 1.96l1.192.238a1 1 0 01.785.785l.238 1.192a1 1 0 001.96 0l.238-1.192a1 1 0 01.785-.785l1.192-.238a1 1 0 000-1.96l-1.192-.238a1 1 0 01-.785-.785l-.238-1.192zM6.949 5.684a1 1 0 00-1.898 0l-.683 2.051a1 1 0 01-.95.95l-2.051.683a1 1 0 000 1.898l2.051.683a1 1 0 01.95.95l.683 2.051a1 1 0 001.898 0l.683-2.051a1 1 0 01.95-.95l2.051-.683a1 1 0 000-1.898l-2.051-.683a1 1 0 01-.95-.95l-.683-2.051z" />
            </svg>
            Magic Edit
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <div className="flex justify-center mb-6 bg-slate-100 rounded-xl p-4 border border-slate-200 border-dashed">
             <img 
                src={`data:image/png;base64,${image.base64}`} 
                alt="Original" 
                className="max-h-64 object-contain shadow-sm bg-white" 
             />
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-700">
              What would you like to change?
            </label>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Add a cute puppy, Remove the trees, Add a hat..."
              className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && !isGenerating && handleEdit()}
            />
            {error && <p className="text-red-500 text-sm bg-red-50 p-2 rounded-lg">{error}</p>}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-4 py-2 rounded-lg font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                disabled={isGenerating}
            >
                Cancel
            </button>
            <button
                onClick={handleEdit}
                disabled={isGenerating || !prompt.trim()}
                className={`px-6 py-2 rounded-lg font-bold text-white flex items-center gap-2 transition-all ${
                    isGenerating || !prompt.trim()
                    ? 'bg-indigo-300 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200'
                }`}
            >
                {isGenerating ? (
                     <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Editing...
                    </>
                ) : (
                    'Generate Edit'
                )}
            </button>
        </div>
      </div>
    </div>
  );
};
