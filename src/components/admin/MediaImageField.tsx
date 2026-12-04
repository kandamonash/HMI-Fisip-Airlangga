import React, { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormField, TextInput } from '@/src/components/ui/FormControls';
import { deleteMediaFile, uploadMediaFile, type MediaFolder } from '@/src/services/storageService';

interface MediaImageFieldProps {
  id: string;
  label: string;
  folder: MediaFolder;
  aspectRatio?: '16/9' | '3/4' | '1/1';
  imageUrl: string | null;
  imagePath: string | null;
  altText?: string;
  caption?: string;
  requireAlt?: boolean;
  showAlt?: boolean;
  showCaption?: boolean;
  helperText?: string;
  onChangeImage: (next: { url: string | null; path: string | null }) => void;
  onChangeAlt?: (alt: string) => void;
  onChangeCaption?: (caption: string) => void;
  altError?: string | null;
}

export function MediaImageField({
  id,
  label,
  folder,
  aspectRatio = '16/9',
  imageUrl,
  imagePath,
  altText = '',
  caption = '',
  requireAlt = false,
  showAlt = true,
  showCaption = false,
  helperText = 'Format JPG, PNG, atau WebP. Ukuran maksimal 3 MB.',
  onChangeImage,
  onChangeAlt,
  onChangeCaption,
  altError,
}: MediaImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const tempUploadedPathsRef = useRef<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const cleanupTempPath = async (pathToClean: string | null) => {
    if (!pathToClean || !tempUploadedPathsRef.current.has(pathToClean)) return;
    tempUploadedPathsRef.current.delete(pathToClean);
    await deleteMediaFile(pathToClean);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previousTempPath = imagePath;
    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await uploadMediaFile(file, folder);
      tempUploadedPathsRef.current.add(uploaded.path);
      onChangeImage({ url: uploaded.publicUrl, path: uploaded.path });
      if (previousTempPath && previousTempPath !== uploaded.path) {
        void cleanupTempPath(previousTempPath);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    } finally {
      setUploading(false);
    }
  };

  const handleClearImage = () => {
    if (imagePath) {
      void cleanupTempPath(imagePath);
    }
    onChangeImage({ url: null, path: null });
  };

  const ratioClass =
    aspectRatio === '3/4'
      ? 'aspect-[3/4] max-w-[12rem]'
      : aspectRatio === '1/1'
        ? 'aspect-square max-w-[10rem]'
        : 'aspect-[16/9] max-w-md';

  return (
    <div className="p-4 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--color-ink-primary)] m-0">{label}</p>
          <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">{helperText}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Mengunggah...' : imageUrl ? 'Ganti Gambar' : 'Unggah Gambar'}</span>
          </Button>
          {imageUrl && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={uploading}
              onClick={handleClearImage}
              className="text-[var(--color-status-error-text)]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Hapus Gambar</span>
            </Button>
          )}
        </div>

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-[var(--color-status-error-text)] m-0">
          {uploadError}
        </p>
      )}

      {imageUrl && (
        <div className="space-y-3 pt-2 border-t border-[var(--color-border-hairline)]">
          <div
            className={`${ratioClass} w-full overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]`}
          >
            <img
              src={imageUrl}
              alt={altText || label}
              className="w-full h-full object-cover"
            />
          </div>

          {showAlt && onChangeAlt && (
            <FormField
              id={`${id}-alt`}
              label="Teks Alternatif Gambar (Alt Text)"
              required={requireAlt}
              error={altError}
              helperText="Jelaskan isi foto secara singkat untuk aksesibilitas pembaca layar."
            >
              <TextInput
                id={`${id}-alt`}
                value={altText}
                hasError={Boolean(altError)}
                placeholder="Deskripsi singkat isi foto..."
                onChange={(e) => onChangeAlt(e.target.value)}
              />
            </FormField>
          )}

          {showCaption && onChangeCaption && (
            <FormField id={`${id}-caption`} label="Keterangan Foto (Caption, opsional)">
              <TextInput
                id={`${id}-caption`}
                value={caption}
                placeholder="Keterangan atau sumber foto..."
                onChange={(e) => onChangeCaption(e.target.value)}
              />
            </FormField>
          )}
        </div>
      )}
    </div>
  );
}
