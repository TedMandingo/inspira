import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import type { Category, EntryType, InspirationItem } from '../types/inspira';
import { dbGetBlob } from '../utils/db';
import {
  formatBytes,
  getDomain,
  parseTagsInput,
  parseVideoUrl,
  validateSourceUrl,
  validateUploadFile,
} from '../utils/validation';
import { Icon } from './Icon';

export interface SaveInspirationDraft {
  id?: string;
  type: EntryType;
  title: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pendingFile: File | null;
  keepBlobId: string | null;
}

interface AddEditModalProps {
  open: boolean;
  editingItem: InspirationItem | null;
  categories: Category[];
  onClose: () => void;
  onSave: (draft: SaveInspirationDraft) => Promise<void>;
  onNotify: (msg: string, kind?: 'info' | 'warn') => void;
  onOpenCreateCategory: () => void;
}

const ENTRY_TYPES: Array<{ type: EntryType; label: string }> = [
  { type: 'image', label: 'Image' },
  { type: 'video', label: 'Video' },
  { type: 'link', label: 'Link' },
  { type: 'text', label: 'Idea' },
];

export function AddEditModal({
  open,
  editingItem,
  categories,
  onClose,
  onSave,
  onNotify,
  onOpenCreateCategory,
}: AddEditModalProps) {
  const [selectedType, setSelectedType] = useState<EntryType>('image');
  const [selectedCategory, setSelectedCategory] = useState<string>('design');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [keepBlobId, setKeepBlobId] = useState<string | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setUrlError(null);
    setPreviewError(false);
    setSaving(false);
    setPendingFile(null);

    if (editingItem) {
      setSelectedType(editingItem.type);
      setSelectedCategory(editingItem.category);
      setTitle(editingItem.title || '');
      setDescription(editingItem.description || '');
      setUrl(editingItem.url || '');
      setTagsText((editingItem.tags || []).join(', '));
      setKeepBlobId(editingItem.blobId || null);
    } else {
      setSelectedType('image');
      setSelectedCategory(categories[0]?.id || 'design');
      setTitle('');
      setDescription('');
      setUrl('');
      setTagsText('');
      setKeepBlobId(null);
    }

    const focusTimer = window.setTimeout(() => titleInputRef.current?.focus(), 40);
    return () => window.clearTimeout(focusTimer);
  }, [open, editingItem, categories]);

  // Hydrate preview URL from pending file or stored IndexedDB blob
  useEffect(() => {
    if (!open) {
      setPreviewObjectUrl(null);
      return;
    }

    let revoked = false;
    let objectUrl: string | null = null;

    if (pendingFile) {
      objectUrl = URL.createObjectURL(pendingFile);
      setPreviewObjectUrl(objectUrl);
      return () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
    }

    if (keepBlobId) {
      dbGetBlob(keepBlobId)
        .then((blob) => {
          if (!blob || revoked) return;
          objectUrl = URL.createObjectURL(blob);
          setPreviewObjectUrl(objectUrl);
        })
        .catch(() => {
          if (!revoked) setPreviewObjectUrl(null);
        });
      return () => {
        revoked = true;
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
    }

    setPreviewObjectUrl(null);
    return undefined;
  }, [open, pendingFile, keepBlobId]);

  if (!open) return null;

  const handleFileSelected = (file: File) => {
    const err = validateUploadFile(file);
    if (err) {
      setFormError(err);
      onNotify(err, 'warn');
      return;
    }
    const nextType: EntryType = file.type.startsWith('image/') ? 'image' : 'video';
    setSelectedType(nextType);
    setPendingFile(file);
    setKeepBlobId(null);
    setUrl('');
    setUrlError(null);
    setPreviewError(false);
    setFormError(null);

    if (!title.trim()) {
      const cleanedName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      if (cleanedName) {
        setTitle(cleanedName.charAt(0).toUpperCase() + cleanedName.slice(1));
      }
    }
    onNotify(`Attached ${file.name} (${formatBytes(file.size)})`);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleUrlChange = (nextUrl: string) => {
    setUrl(nextUrl);
    setPreviewError(false);
    setFormError(null);
    if (nextUrl.trim()) {
      // Entering a URL replaces any previously attached local file/blob
      setPendingFile(null);
      setKeepBlobId(null);
      const check = validateSourceUrl(nextUrl);
      setUrlError(check.valid ? null : check.error ?? 'Invalid URL');
    } else {
      setUrlError(null);
    }
  };

  const clearAttachedMedia = () => {
    setPendingFile(null);
    setKeepBlobId(null);
    setUrl('');
    setUrlError(null);
    setPreviewError(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const isText = selectedType === 'text';

    let normalizedUrl = '';
    if (!isText && url.trim()) {
      const check = validateSourceUrl(url);
      if (!check.valid) {
        setUrlError(check.error ?? 'Invalid URL');
        onNotify(check.error ?? 'Invalid URL', 'warn');
        return;
      }
      normalizedUrl = check.normalized;
    }

    if (
      !trimmedTitle &&
      !trimmedDesc &&
      !normalizedUrl &&
      !pendingFile &&
      !keepBlobId
    ) {
      const msg = 'Add a title, note, source URL, or file first.';
      setFormError(msg);
      onNotify(msg, 'warn');
      return;
    }

    if (selectedType === 'link' && !normalizedUrl) {
      const msg = 'A destination URL is required for link entries.';
      setUrlError(msg);
      onNotify(msg, 'warn');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingItem?.id,
        type: selectedType,
        title: trimmedTitle || (normalizedUrl ? getDomain(normalizedUrl) : 'Untitled'),
        description: trimmedDesc,
        url: isText ? '' : normalizedUrl,
        category: selectedCategory,
        tags: parseTagsInput(tagsText),
        pendingFile: isText ? null : pendingFile,
        keepBlobId: isText ? null : keepBlobId,
      });
    } finally {
      setSaving(false);
    }
  };

  const urlLabel =
    selectedType === 'link'
      ? 'Destination URL'
      : selectedType === 'video'
        ? 'Video source'
        : 'Image source';

  const urlPlaceholder =
    selectedType === 'link'
      ? 'https://…'
      : selectedType === 'video'
        ? 'YouTube, Vimeo, or direct video URL'
        : '…or paste an image URL';

  const renderPreview = () => {
    if (selectedType === 'text') return null;

    if (previewObjectUrl) {
      return (
        <div className="preview-box">
          {selectedType === 'video' ? (
            <video src={previewObjectUrl} controls muted playsInline />
          ) : (
            <img src={previewObjectUrl} alt="Upload preview" />
          )}
          <div className="preview-clear">
            <span>{pendingFile ? `${pendingFile.name} · ${formatBytes(pendingFile.size)}` : 'Stored local media'}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAttachedMedia}>
              Clear source
            </button>
          </div>
        </div>
      );
    }

    const check = validateSourceUrl(url);
    if (!url.trim() || !check.valid) return null;

    if (selectedType === 'image') {
      return (
        <div className="preview-box">
          {!previewError ? (
            <img
              src={check.normalized}
              alt="URL preview"
              onError={() => setPreviewError(true)}
            />
          ) : (
            <div className="type-banner">
              <Icon name="alert" />
              <span>Preview unavailable — check image URL</span>
            </div>
          )}
          <div className="preview-clear">
            <span>{getDomain(check.normalized)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAttachedMedia}>
              Clear URL
            </button>
          </div>
        </div>
      );
    }

    if (selectedType === 'video') {
      const embed = parseVideoUrl(check.normalized);
      if (!embed) return null;
      return (
        <div className="preview-box">
          {embed.kind === 'video' ? (
            <video src={embed.src} controls muted playsInline />
          ) : (
            <div className="type-banner">
              <Icon name="video" />
              <span>
                {embed.kind === 'youtube' ? 'YouTube' : 'Vimeo'} · {embed.videoId}
              </span>
            </div>
          )}
          <div className="preview-clear">
            <span>{getDomain(check.normalized)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAttachedMedia}>
              Clear URL
            </button>
          </div>
        </div>
      );
    }

    if (selectedType === 'link') {
      return (
        <div className="preview-box">
          <div className="type-banner" style={{ padding: '16px 12px' }}>
            <Icon name="link" />
            <span>{getDomain(check.normalized)}</span>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="overlay on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <h2 id="add-modal-title">{editingItem ? 'Edit entry' : 'New entry'}</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close modal">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="fg">
            <label>Entry type</label>
            <div className="type-row">
              {ENTRY_TYPES.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  className={`type-opt ${selectedType === opt.type ? 'on' : ''}`}
                  onClick={() => {
                    setSelectedType(opt.type);
                    setUrlError(null);
                    setPreviewError(false);
                  }}
                >
                  <Icon name={opt.type} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {selectedType !== 'text' && (
            <div className="fg">
              <label>{urlLabel}</label>
              {selectedType !== 'link' && (
                <>
                  <div
                    className={`drop ${dragOver ? 'over' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                  >
                    <Icon name="upload" />
                    <div className="dz-t">
                      Drop a file or <b>click to browse</b>
                    </div>
                    <div className="dz-s">PNG · JPG · GIF · WEBP · MP4 · WEBM — 40MB max</div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="fh"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                  />
                </>
              )}

              <div className="url-wrap">
                <Icon name="link" />
                <input
                  type="text"
                  className="inp"
                  value={url}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder={urlPlaceholder}
                  aria-invalid={Boolean(urlError)}
                />
              </div>
              {urlError && <div className="fg-error">{urlError}</div>}
              {renderPreview()}
            </div>
          )}

          <div className="fg">
            <label htmlFor="entry-title-input">Title</label>
            <input
              ref={titleInputRef}
              id="entry-title-input"
              type="text"
              className="inp"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError(null);
              }}
              placeholder="Name this spark"
            />
          </div>

          <div className="fg">
            <label htmlFor="entry-desc-input">Notes</label>
            <textarea
              id="entry-desc-input"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFormError(null);
              }}
              placeholder="What drew you to it? What could it become?"
            />
          </div>

          <div className="fg">
            <label htmlFor="entry-tags-input">Tags (comma-separated)</label>
            <input
              id="entry-tags-input"
              type="text"
              className="inp"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="palette, typography, grid, motion"
            />
          </div>

          <div className="fg">
            <label>
              <span>Category</span>
              <button
                type="button"
                className="filter-reset-pill"
                onClick={onOpenCreateCategory}
              >
                + New category
              </button>
            </label>
            <div className="cat-pick">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-opt ${selectedCategory === cat.id ? 'on' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <Icon name={cat.icon} />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {formError && <div className="fg-error">{formError}</div>}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-solid" onClick={handleSubmit} disabled={saving}>
            {saving ? (
              <>
                <span className="spin" />
                Saving
              </>
            ) : (
              <>
                <Icon name="check" />
                {editingItem ? 'Update entry' : 'Save entry'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
