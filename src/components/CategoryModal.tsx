import { useState } from 'react';
import { ICON_KEYS } from '../data/categories';
import type { Category, IconKey } from '../types/inspira';
import { Icon } from './Icon';

interface CategoryModalProps {
  open: boolean;
  existingCategories: Category[];
  onClose: () => void;
  onCreate: (name: string, icon: IconKey) => Promise<void>;
}

export function CategoryModal({
  open,
  existingCategories,
  onClose,
  onCreate,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconKey>('star');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a category name.');
      return;
    }
    if (existingCategories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('A category with that name already exists.');
      return;
    }

    setSaving(true);
    try {
      await onCreate(trimmed, icon);
      setName('');
      setIcon('star');
      setError(null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="overlay on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-sm">
        <div className="modal-head">
          <h2 id="category-modal-title">New category</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="fg">
            <label htmlFor="new-category-name">Category name</label>
            <input
              id="new-category-name"
              type="text"
              className="inp"
              value={name}
              maxLength={32}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Motion Systems"
              autoFocus
            />
            {error && <div className="fg-error">{error}</div>}
          </div>

          <div className="fg">
            <label>Glyph icon</label>
            <div className="icon-pick">
              {ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`icon-opt ${icon === key ? 'on' : ''}`}
                  onClick={() => setIcon(key)}
                  aria-label={`Icon ${key}`}
                >
                  <Icon name={key} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-solid" onClick={handleSubmit} disabled={saving}>
            <Icon name="check" />
            Create category
          </button>
        </div>
      </div>
    </div>
  );
}
