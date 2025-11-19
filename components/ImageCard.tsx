import React, { useState } from 'react';
import { GeneratedImage } from '../types';

interface ImageCardProps {
  image: GeneratedImage;
  onEdit: (image: GeneratedImage) => void;
}

export const ImageCard: React.FC<ImageCardProps> = ({ image, onEdit }) => {
  const [copied, setCopied] = useState(false);

  const imageUrl = `data:image/png;base64,${image.base64}`;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `coloring-page-${image.theme.replace(/\s+/g, '-').toLowerCase()}-${image.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopy = async () => {
    try {
      const blob = await (await fetch(imageUrl)).blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob,
        }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  return (
    <div className="group relative bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden transition-all hover:shadow-md hover:border-indigo-200">
      <div className="aspect-[3/4] w-full bg-slate-50 relative">
        <img
          src={imageUrl}
          alt={`Coloring page for ${image.theme}`}
          className="w-full h-full object-contain p-4"
        />
        
        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-end justify-center p-4 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto">
          <div className="flex gap-2 w-full">
            <button
              onClick={() => onEdit(image)}
              className="flex-1 bg-white text-indigo-600 py-2 rounded-lg font-bold text-sm shadow-sm hover:bg-indigo-50 active:scale-95 transition-transform flex items-center justify-center gap-1"
              title="Magic Edit"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M15.98 1.804a1 1 0 00-1.96 0l-.24 1.192a1 1 0 01-.784.785l-1.192.238a1 1 0 000 1.96l1.192.238a1 1 0 01.785.785l.238 1.192a1 1 0 001.96 0l.238-1.192a1 1 0 01.785-.785l1.192-.238a1 1 0 000-1.96l-1.192-.238a1 1 0 01-.785-.785l-.238-1.192zM6.949 5.684a1 1 0 00-1.898 0l-.683 2.051a1 1 0 01-.95.95l-2.051.683a1 1 0 000 1.898l2.051.683a1 1 0 01.95.95l.683 2.051a1 1 0 001.898 0l.683-2.051a1 1 0 01.95-.95l2.051-.683a1 1 0 000-1.898l-2.051-.683a1 1 0 01-.95-.95l-.683-2.051z" />
              </svg>
              Edit
            </button>
            <button
              onClick={handleCopy}
              className="bg-white text-slate-700 p-2 rounded-lg font-bold text-sm shadow-sm hover:bg-indigo-50 active:scale-95 transition-transform"
              title="Copy to clipboard"
            >
              {copied ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-green-600">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                   <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" />
                   <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h8a2 2 0 00-2-2H5z" />
                </svg>
              )}
            </button>
            <button
              onClick={handleDownload}
              className="bg-indigo-600 text-white p-2 rounded-lg font-bold text-sm shadow-sm hover:bg-indigo-700 active:scale-95 transition-transform"
              title="Download"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      
      <div className="p-3 border-t border-slate-100 bg-white">
        <p className="text-xs font-bold text-indigo-500 uppercase tracking-wider truncate">{image.theme}</p>
        <p className="text-xs text-slate-400 truncate">ID: {image.id.slice(0, 8)}</p>
      </div>
    </div>
  );
};
