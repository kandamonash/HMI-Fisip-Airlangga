import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { sanitizeEditorialHtml } from '@/src/lib/sanitize';
import { isValidHttpOrHttpsUrl } from '@/src/lib/validation';
import { uploadMediaFile } from '@/src/services/storageService';

interface RichTextEditorProps {
  id: string;
  label: string;
  value: string;
  onChange: (html: string) => void;
  error?: string | null;
  helperText?: string;
}

export function RichTextEditor({
  id,
  label,
  value,
  onChange,
  error,
  helperText,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const linkDialogId = useId();

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [showImageAltPrompt, setShowImageAltPrompt] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingAlt, setPendingAlt] = useState('');
  const [pendingCaption, setPendingCaption] = useState('');

  // Sync external value updates when loading a different record
  useEffect(() => {
    if (!editorRef.current) return;
    if (editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeEditorialHtml(value);
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    onChange(sanitizeEditorialHtml(editorRef.current.innerHTML));
  };

  const execFormat = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleApplyLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidHttpOrHttpsUrl(linkUrl)) {
      return;
    }
    editorRef.current?.focus();
    document.execCommand('createLink', false, linkUrl.trim());
    setShowLinkModal(false);
    setLinkUrl('https://');
    emitChange();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setPendingFile(file);
    setPendingAlt('');
    setPendingCaption('');
    setShowImageAltPrompt(true);
  };

  const handleInsertUploadedImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingFile || pendingAlt.trim().length < 3) return;
    setUploadingImage(true);
    setUploadError(null);
    try {
      const uploaded = await uploadMediaFile(pendingFile, 'articles');
      const altSafe = pendingAlt.trim().replace(/"/g, '&quot;');
      const captionSafe = pendingCaption.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const figureHtml = `<figure><img src="${uploaded.publicUrl}" alt="${altSafe}" />${
        captionSafe ? `<figcaption>${captionSafe}</figcaption>` : ''
      }</figure><p></p>`;

      editorRef.current?.focus();
      document.execCommand('insertHTML', false, figureHtml);
      emitChange();
      setShowImageAltPrompt(false);
      setPendingFile(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal menyisipkan gambar.');
    } finally {
      setUploadingImage(false);
    }
  };

  const toolbarButtons = [
    { label: 'Paragraf', icon: Pilcrow, action: () => execFormat('formatBlock', 'P') },
    { label: 'Heading H2', icon: Heading2, action: () => execFormat('formatBlock', 'H2') },
    { label: 'Heading H3', icon: Heading3, action: () => execFormat('formatBlock', 'H3') },
    { label: 'Tebal', icon: Bold, action: () => execFormat('bold') },
    { label: 'Miring', icon: Italic, action: () => execFormat('italic') },
    { label: 'Kutipan', icon: Quote, action: () => execFormat('formatBlock', 'BLOCKQUOTE') },
    { label: 'Daftar Poin', icon: List, action: () => execFormat('insertUnorderedList') },
    { label: 'Daftar Bernomor', icon: ListOrdered, action: () => execFormat('insertOrderedList') },
  ];

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-[var(--color-ink-primary)]">
        {label}
      </label>

      <div
        className={`border rounded-[4px] bg-[var(--color-surface-canvas)] ${
          error ? 'border-[var(--color-status-error-border)]' : 'border-[var(--color-border-control)]'
        }`}
      >
        {/* Toolbar */}
        <div
          role="toolbar"
          aria-label="Pemformatan naskah"
          className="flex flex-wrap items-center gap-1 p-2 bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)]"
        >
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                onClick={btn.action}
                className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] px-2 rounded-[4px] border border-transparent text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] hover:border-[var(--color-border-hairline)] cursor-pointer"
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </button>
            );
          })}

          <button
            type="button"
            title="Sisipkan Tautan"
            aria-label="Sisipkan Tautan"
            onClick={() => setShowLinkModal((prev) => !prev)}
            className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] px-2 rounded-[4px] border border-transparent text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            title="Sisipkan Gambar dan Caption"
            aria-label="Sisipkan Gambar dan Caption"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-xs font-medium text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Sisip Gambar</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="sr-only"
          />
        </div>

        {/* Inline Link Form */}
        {showLinkModal && (
          <form
            id={linkDialogId}
            onSubmit={handleApplyLink}
            className="p-3 bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)] flex flex-wrap items-center gap-2"
          >
            <label htmlFor={`${id}-link-url`} className="text-xs font-medium">
              Tautan URL:
            </label>
            <input
              id={`${id}-link-url`}
              type="url"
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 min-w-[12rem] min-h-[38px] px-2.5 text-sm bg-white border border-[var(--color-border-control)] rounded-[4px]"
            />
            <Button type="submit" size="sm" variant="primary">
              Terapkan
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowLinkModal(false)}
            >
              Batal
            </Button>
          </form>
        )}

        {/* Inline Image Alt & Caption Form */}
        {showImageAltPrompt && pendingFile && (
          <form
            onSubmit={handleInsertUploadedImage}
            className="p-3 bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)] space-y-2"
          >
            <p className="text-xs font-semibold text-[var(--color-ink-primary)] m-0">
              Sisipkan Gambar: {pendingFile.name}
            </p>
            {uploadError && (
              <p className="text-xs text-[var(--color-status-error-text)] m-0">{uploadError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                minLength={3}
                placeholder="Teks alternatif gambar (Alt Text, wajib)"
                value={pendingAlt}
                onChange={(e) => setPendingAlt(e.target.value)}
                className="min-h-[38px] px-2.5 text-sm bg-white border border-[var(--color-border-control)] rounded-[4px]"
              />
              <input
                type="text"
                placeholder="Keterangan / Caption foto (opsional)"
                value={pendingCaption}
                onChange={(e) => setPendingCaption(e.target.value)}
                className="min-h-[38px] px-2.5 text-sm bg-white border border-[var(--color-border-control)] rounded-[4px]"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" variant="primary" disabled={uploadingImage}>
                {uploadingImage ? 'Mengunggah...' : 'Unggah & Sisipkan'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={uploadingImage}
                onClick={() => {
                  setShowImageAltPrompt(false);
                  setPendingFile(null);
                }}
              >
                Batal
              </Button>
            </div>
          </form>
        )}

        {/* Editable Prose Surface */}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          onInput={emitChange}
          onBlur={emitChange}
          className="editorial-prose min-h-[260px] max-w-none p-4 focus:outline-none"
        />
      </div>

      {helperText && !error && (
        <p className="text-[0.8125rem] text-[var(--color-ink-muted)] m-0">{helperText}</p>
      )}
      {error && (
        <p role="alert" className="text-[0.8125rem] font-medium text-[var(--color-status-error-text)] m-0">
          {error}
        </p>
      )}
    </div>
  );
}
