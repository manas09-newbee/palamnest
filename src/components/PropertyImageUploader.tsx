import { useState, type ChangeEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Star,
  Trash2,
} from 'lucide-react';
import {
  uploadPropertyImages,
  validatePropertyImageFile,
} from '../services/propertyRepository';
import { compressPropertyImage } from '../utils/imageCompress';

interface PropertyImageUploaderProps {
  ownerId: string;
  propertyId: string;
  imageUrls: string[];
  maxImages?: number;
  uploading: boolean;
  onUploadingChange: (busy: boolean) => void;
  onChange: (nextUrls: string[]) => void;
  onTrackNewUpload: (url: string) => void;
  onStageRemoval: (url: string) => void;
  onError: (msg: string | null) => void;
}

export function PropertyImageUploader({
  ownerId,
  propertyId,
  imageUrls,
  maxImages = 10,
  uploading,
  onUploadingChange,
  onChange,
  onTrackNewUpload,
  onStageRemoval,
  onError,
}: PropertyImageUploaderProps) {
  const [compressing, setCompressing] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const rawFiles = Array.from(fileList);
    e.target.value = '';
    onError(null);

    if (imageUrls.length + rawFiles.length > maxImages) {
      onError(`You can upload at most ${maxImages} photographs per listing.`);
      return;
    }

    onUploadingChange(true);
    setCompressing(true);

    try {
      const processedFiles: File[] = [];
      for (const raw of rawFiles) {
        if (!raw.type.startsWith('image/')) {
          throw new Error(
            `"${raw.name}" is not a supported image format. Allowed: JPG, JPEG, PNG, WebP.`,
          );
        }
        const compressed = await compressPropertyImage(raw);
        const validationErr = validatePropertyImageFile(compressed);
        if (validationErr) {
          throw new Error(validationErr);
        }
        processedFiles.push(compressed);
      }

      setCompressing(false);
      const uploadedUrls = await uploadPropertyImages(
        ownerId,
        propertyId,
        processedFiles,
      );
      uploadedUrls.forEach((url) => onTrackNewUpload(url));
      onChange([...imageUrls, ...uploadedUrls]);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setCompressing(false);
      onUploadingChange(false);
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= imageUrls.length) return;
    const copy = [...imageUrls];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onChange(copy);
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    const copy = [...imageUrls];
    const [moved] = copy.splice(index, 1);
    copy.unshift(moved);
    onChange(copy);
  };

  const handleRemove = (url: string) => {
    // Stage deletion locally so clicking Cancel never leaves broken DB links
    onStageRemoval(url);
    onChange(imageUrls.filter((item) => item !== url));
  };

  return (
    <div className="space-y-3 border-t border-slate-200 pt-4">
      <div>
        <span className="block text-xs font-semibold text-slate-700">
          Property photographs (up to {maxImages} · auto-compressed to WebP, max
          5 MB each)
        </span>
        <p className="mt-0.5 text-xs text-slate-500">
          The first photo is used as the cover image. Removed photos are deleted
          from Storage only after you save.
        </p>
      </div>

      <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 cursor-pointer">
        <ImagePlus className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        <span>
          {compressing
            ? 'Optimizing photographs...'
            : uploading
              ? 'Uploading photographs...'
              : 'Choose photographs'}
        </span>
        <input
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => void handleFileChange(e)}
          disabled={uploading}
          className="sr-only"
        />
      </label>

      {imageUrls.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {imageUrls.map((url, idx) => (
            <div
              key={url}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              <img
                src={url}
                alt={`Property upload ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="h-28 w-full object-cover"
              />
              {idx === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-md bg-[#0F2942]/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Cover
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemove(url)}
                aria-label={`Remove photograph ${idx + 1}`}
                className="absolute right-1.5 top-1.5 rounded-lg bg-white/95 p-1 text-slate-700 shadow-sm hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-between gap-1 bg-white px-1.5 py-1 border-t border-slate-200">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  aria-label={`Move photograph ${idx + 1} left`}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {idx > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleMakeCover(idx)}
                    className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#0F2942] hover:bg-slate-100 cursor-pointer"
                  >
                    <Star className="h-3 w-3" aria-hidden="true" />
                    Cover
                  </button>
                ) : (
                  <span className="text-[10px] font-medium text-emerald-700">
                    Primary
                  </span>
                )}
                <button
                  type="button"
                  disabled={idx === imageUrls.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  aria-label={`Move photograph ${idx + 1} right`}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
