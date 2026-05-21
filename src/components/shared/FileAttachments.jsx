import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Paperclip, Upload, X, FileText, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

/**
 * Reusable file attachment component.
 * Props:
 *   label        - section label (e.g. "Lease Agreements")
 *   accept       - file accept string (default ".pdf,.jpg,.jpeg,.png,.doc,.docx")
 *   value        - array of { url, name } or plain url strings
 *   onChange     - called with updated array of { url, name }
 *   maxFiles     - optional cap (default 10)
 */
export default function FileAttachments({ label = 'Attachments', accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx', value = [], onChange, maxFiles = 10 }) {
  const [uploading, setUploading] = useState(false);

  // Normalize to objects
  const files = value.map(f => typeof f === 'string' ? { url: f, name: f.split('/').pop() } : f);

  const handleFileChange = async (e) => {
    const selected = Array.from(e.target.files);
    if (!selected.length) return;
    setUploading(true);
    const uploads = await Promise.all(
      selected.map(async (file) => {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        return { url: file_url, name: file.name };
      })
    );
    onChange([...files, ...uploads].slice(0, maxFiles));
    setUploading(false);
    e.target.value = '';
  };

  const remove = (index) => {
    const updated = files.filter((_, i) => i !== index);
    onChange(updated);
  };

  const getFileIcon = (name = '') => {
    if (/\.(jpg|jpeg|png|gif|webp)$/i.test(name)) return '🖼️';
    if (/\.pdf$/i.test(name)) return '📄';
    if (/\.(doc|docx)$/i.test(name)) return '📝';
    return '📎';
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5">
        <Paperclip className="w-3.5 h-3.5" /> {label}
      </Label>

      {files.length > 0 && (
        <div className="space-y-1.5">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-md border bg-muted/40 text-sm">
              <span className="text-base leading-none">{getFileIcon(f.name)}</span>
              <span className="flex-1 truncate text-xs text-foreground">{f.name}</span>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button onClick={() => remove(i)} className="text-muted-foreground hover:text-destructive">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {files.length < maxFiles && (
        <label className={`flex items-center gap-2 px-3 py-2 rounded-md border border-dashed cursor-pointer text-xs text-muted-foreground hover:bg-muted/50 transition-colors ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading...' : `Attach file${files.length > 0 ? 's' : ''} (PDF, image, doc)`}
          <input type="file" className="hidden" accept={accept} multiple onChange={handleFileChange} disabled={uploading} />
        </label>
      )}
    </div>
  );
}