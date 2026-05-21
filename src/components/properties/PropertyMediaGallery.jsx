import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Upload, X, Loader2, Play, Image, ChevronLeft, ChevronRight } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const isVideo = (name = '', url = '') =>
  /\.(mp4|mov|avi|webm|mkv|m4v)$/i.test(name) || /\.(mp4|mov|avi|webm|mkv|m4v)$/i.test(url);

export default function PropertyMediaGallery({ value = [], onChange }) {
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState(null); // index

  const handleFileChange = async (e) => {
    const selected = Array.from(e.target.files);
    if (!selected.length) return;
    setUploading(true);
    const uploads = await Promise.all(
      selected.map(async (file) => {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        return {
          url: file_url,
          name: file.name,
          type: file.type.startsWith('video/') ? 'video' : 'photo',
        };
      })
    );
    onChange([...value, ...uploads]);
    setUploading(false);
    e.target.value = '';
  };

  const remove = (i) => {
    onChange(value.filter((_, idx) => idx !== i));
    if (lightbox === i) setLightbox(null);
  };

  const prev = () => setLightbox((l) => (l > 0 ? l - 1 : value.length - 1));
  const next = () => setLightbox((l) => (l < value.length - 1 ? l + 1 : 0));

  return (
    <div className="space-y-3">
      <Label className="flex items-center gap-1.5">
        <Image className="w-3.5 h-3.5" /> Photos & Videos
      </Label>

      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((item, i) => {
            const vid = item.type === 'video' || isVideo(item.name, item.url);
            return (
              <div
                key={i}
                className="relative group aspect-square rounded-lg overflow-hidden border bg-muted cursor-pointer"
                onClick={() => setLightbox(i)}
              >
                {vid ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <video src={item.url} className="w-full h-full object-cover opacity-70" muted />
                    <Play className="absolute w-6 h-6 text-white drop-shadow" />
                  </div>
                ) : (
                  <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); remove(i); }}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <label className={`flex items-center gap-2 px-3 py-2.5 rounded-md border border-dashed cursor-pointer text-xs text-muted-foreground hover:bg-muted/50 transition-colors ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
        {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
        {uploading ? 'Uploading...' : 'Upload photos or videos'}
        <input
          type="file"
          className="hidden"
          accept="image/*,video/*"
          multiple
          onChange={handleFileChange}
          disabled={uploading}
        />
      </label>

      {/* Lightbox */}
      {lightbox !== null && value[lightbox] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white"
            onClick={() => setLightbox(null)}
          >
            <X className="w-7 h-7" />
          </button>
          {value.length > 1 && (
            <>
              <button
                className="absolute left-4 text-white/80 hover:text-white p-2"
                onClick={(e) => { e.stopPropagation(); prev(); }}
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                className="absolute right-4 text-white/80 hover:text-white p-2"
                onClick={(e) => { e.stopPropagation(); next(); }}
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </>
          )}
          <div
            className="max-w-4xl max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {value[lightbox].type === 'video' || isVideo(value[lightbox].name, value[lightbox].url) ? (
              <video
                src={value[lightbox].url}
                controls
                autoPlay
                className="max-h-[85vh] max-w-full rounded-lg"
              />
            ) : (
              <img
                src={value[lightbox].url}
                alt={value[lightbox].name}
                className="max-h-[85vh] max-w-full rounded-lg object-contain"
              />
            )}
          </div>
          <div className="absolute bottom-4 text-white/60 text-sm">
            {lightbox + 1} / {value.length}
          </div>
        </div>
      )}
    </div>
  );
}