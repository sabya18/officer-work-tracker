import React, { useState } from 'react';
import { Camera, FileText, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import type { AttachmentItem } from '../types';
import { formatBytes, processFileAttachment } from '../utils/imageUtils';

interface AttachmentUploaderProps {
  attachments: AttachmentItem[];
  onChange: (next: AttachmentItem[]) => void;
  readOnly?: boolean;
  label?: string;
}

export const AttachmentUploader: React.FC<AttachmentUploaderProps> = ({
  attachments,
  onChange,
  readOnly = false,
  label = 'Photos, Letters & Work Orders (Images / PDF)',
}) => {
  const [processing, setProcessing] = useState(false);
  const [zoomItem, setZoomItem] = useState<AttachmentItem | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProcessing(true);
    try {
      const processed: AttachmentItem[] = [];
      for (const file of Array.from(files)) {
        const item = await processFileAttachment(file);
        processed.push(item);
      }
      onChange([...attachments, ...processed]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to process attachment');
    } finally {
      setProcessing(false);
    }
  };

  const removeAttachment = (id: string) => {
    onChange(attachments.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-sm font-medium text-slate-700">{label}</label>

      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium cursor-pointer transition">
            <Camera className="w-4 h-4 text-[#0f4c81]" />
            <span>Camera</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>

          <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium cursor-pointer transition">
            <Upload className="w-4 h-4 text-[#0f4c81]" />
            <span>Upload Image / PDF</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>

          {processing && (
            <span className="text-xs text-slate-500 self-center">Compressing &amp; attaching...</span>
          )}
        </div>
      )}

      {attachments.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          {attachments.map((att) => {
            const isImage = att.mimeType.startsWith('image/');
            return (
              <div
                key={att.id}
                className="relative group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
              >
                {isImage && att.dataUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomItem(att)}
                    className="w-full h-24 block relative cursor-pointer"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 p-1 rounded-md bg-black/60 text-white">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ) : (
                  <a
                    href={att.dataUrl}
                    download={att.name}
                    className="h-24 flex flex-col items-center justify-center p-2 text-center hover:bg-slate-100"
                  >
                    <FileText className="w-7 h-7 text-[#0f4c81] mb-1" />
                    <span className="text-[11px] font-medium text-slate-700 line-clamp-1">
                      {att.name}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatBytes(att.sizeBytes)}</span>
                  </a>
                )}

                <div className="px-2 py-1 bg-white border-t border-slate-100 flex items-center justify-between gap-1">
                  <span className="text-[11px] text-slate-600 truncate">{att.name}</span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                      title="Remove attachment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {zoomItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomItem(null)}
        >
          <div className="w-full max-w-4xl flex justify-between items-center text-white mb-3">
            <span className="text-sm font-medium truncate">{zoomItem.name}</span>
            <button
              type="button"
              onClick={() => setZoomItem(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={zoomItem.dataUrl}
            alt={zoomItem.name}
            className="max-h-[85vh] max-w-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
