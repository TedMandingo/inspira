import { useRef, useState } from 'react';
import type { ParsedImportResult } from '../utils/validation';
import { validateArchiveImport } from '../utils/validation';
import { Icon } from './Icon';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (parsed: ParsedImportResult, mode: 'merge' | 'replace') => Promise<void>;
}

export function ImportModal({ open, onClose, onImport }: ImportModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [preview, setPreview] = useState<ParsedImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const parseText = (text: string) => {
    setRawJson(text);
    if (!text.trim()) {
      setPreview(null);
      return;
    }
    setPreview(validateArchiveImport(text));
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    parseText(text);
  };

  const handleApply = async () => {
    if (!preview || preview.error || preview.validEntries.length === 0) return;
    setImporting(true);
    try {
      await onImport(preview, mode);
      setRawJson('');
      setPreview(null);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="overlay on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <h2 id="import-modal-title">Import archive</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close import">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="fg">
            <label>Choose JSON backup file</label>
            <div
              className="drop"
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileRef.current?.click();
                }
              }}
            >
              <Icon name="upload" />
              <div className="dz-t">
                Select an <b>inspira-archive-*.json</b> export
              </div>
              <div className="dz-s">Validates schema & sanitizes URLs before writing</div>
            </div>
            <input
              ref={fileRef}
              type="file"
              className="fh"
              accept="application/json,.json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>

          <div className="fg">
            <label htmlFor="import-json-input">Or paste JSON payload</label>
            <textarea
              id="import-json-input"
              value={rawJson}
              onChange={(e) => parseText(e.target.value)}
              placeholder='{"app": "Inspira", "entries": [...] }'
              style={{ fontFamily: 'var(--mono)', fontSize: 11.5, minHeight: 110 }}
            />
          </div>

          <div className="fg">
            <label>Import mode</label>
            <div className="type-row" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <button
                type="button"
                className={`type-opt ${mode === 'merge' ? 'on' : ''}`}
                onClick={() => setMode('merge')}
              >
                Merge with existing
              </button>
              <button
                type="button"
                className={`type-opt ${mode === 'replace' ? 'on' : ''}`}
                onClick={() => setMode('replace')}
              >
                Replace archive
              </button>
            </div>
          </div>

          {preview && (
            <div className={`log-row ${preview.error ? 'warn' : ''}`}>
              {preview.error ? (
                <span>{preview.error}</span>
              ) : (
                <span>
                  Ready to import <b>{preview.validEntries.length}</b> entries
                  {preview.customCategories.length > 0
                    ? ` and ${preview.customCategories.length} custom categories`
                    : ''}
                  {preview.skippedCount > 0 ? ` (${preview.skippedCount} invalid skipped)` : ''}.
                </span>
              )}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={importing}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-solid"
            disabled={!preview || Boolean(preview.error) || preview.validEntries.length === 0 || importing}
            onClick={handleApply}
          >
            <Icon name="upload" />
            {importing ? 'Importing…' : 'Import entries'}
          </button>
        </div>
      </div>
    </div>
  );
}
