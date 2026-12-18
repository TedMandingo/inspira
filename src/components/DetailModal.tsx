import { useEffect, useState } from 'react';
import type { Category, InspirationItem } from '../types/inspira';
import { dbGetBlob } from '../utils/db';
import { formatDate, isSafeDisplayUrl, parseVideoUrl } from '../utils/validation';
import { Icon } from './Icon';

interface DetailModalProps {
  item: InspirationItem | null;
  category: Category;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (item: InspirationItem) => void;
  onDuplicate: (item: InspirationItem) => void;
  onDelete: (item: InspirationItem) => void;
  onCopyPermalink: (item: InspirationItem) => void;
  onSelectTag: (tag: string) => void;
}

export function DetailModal({
  item,
  category,
  onClose,
  onToggleFavorite,
  onEdit,
  onDuplicate,
  onDelete,
  onCopyPermalink,
  onSelectTag,
}: DetailModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [brokenImg, setBrokenImg] = useState(false);

  useEffect(() => {
    setBrokenImg(false);
    if (!item?.blobId) {
      setBlobUrl(null);
      return;
    }

    let revoked = false;
    let objectUrl: string | null = null;

    dbGetBlob(item.blobId)
      .then((blob) => {
        if (!blob || revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!revoked) setBlobUrl(null);
      });

    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item]);

  if (!item) return null;

  const renderMedia = () => {
    if (item.type === 'image') {
      const src = item.blobId ? blobUrl : isSafeDisplayUrl(item.url) ? item.url : null;
      if (src && !brokenImg) {
        return (
          <div className="detail-media">
            <img
              src={src}
              alt={`${item.title || 'Inspiration'} (${category.name})`}
              onError={() => setBrokenImg(true)}
            />
          </div>
        );
      }
      return (
        <div className="detail-media">
          <div className="ph">
            <Icon name="image" />
          </div>
        </div>
      );
    }

    if (item.type === 'video') {
      if (item.blobId && blobUrl) {
        return (
          <div className="detail-media">
            <video src={blobUrl} controls playsInline />
          </div>
        );
      }
      const embed = parseVideoUrl(item.url);
      if (embed?.kind === 'youtube' || embed?.kind === 'vimeo') {
        return (
          <div className="detail-media">
            <iframe
              src={embed.embedUrl}
              title={item.title || 'Embedded video'}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
      if (embed?.kind === 'video') {
        return (
          <div className="detail-media">
            <video src={embed.src} controls playsInline />
          </div>
        );
      }
      return (
        <div className="detail-media">
          <div className="ph">
            <Icon name="video" />
          </div>
        </div>
      );
    }

    return (
      <div className="detail-media">
        <div className="ph">
          <Icon name={item.type === 'link' ? 'link' : 'text'} />
        </div>
      </div>
    );
  };

  const canOpenExternal = item.type !== 'text' && isSafeDisplayUrl(item.url) && !item.url.startsWith('/media/');

  return (
    <div
      className="overlay detail-modal on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <h2>Entry detail</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close detail">
            <Icon name="close" />
          </button>
        </div>

        {renderMedia()}

        <div className="detail-in">
          <div className="detail-kicker">
            <span className="card-cat">{category.name}</span>
            <span className="detail-date">
              {item.type} · {formatDate(item.createdAt)}
            </span>
          </div>

          <h3 id="detail-modal-title" className="detail-title">
            {item.title || 'Untitled'}
          </h3>

          {item.description && <div className="detail-desc">{item.description}</div>}

          {item.tags.length > 0 && (
            <div className="detail-tags">
              {item.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="tag-chip"
                  onClick={() => {
                    onSelectTag(tag);
                    onClose();
                  }}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          <div className="detail-acts">
            <button
              type="button"
              className={`btn ${item.favorite ? 'btn-solid' : 'btn-ghost'} btn-sm`}
              onClick={() => onToggleFavorite(item.id)}
            >
              <Icon name="heart" />
              {item.favorite ? 'Favorited' : 'Favorite'}
            </button>

            {canOpenExternal && (
              <a
                className="btn btn-outline btn-sm"
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="external" />
                Open source
              </a>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onCopyPermalink(item)}
            >
              <Icon name="copy" />
              Copy link
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onClose();
                onDuplicate(item);
              }}
            >
              <Icon name="plus" />
              Duplicate
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
            >
              <Icon name="pencil" />
              Edit
            </button>

            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                onClose();
                onDelete(item);
              }}
            >
              <Icon name="trash" />
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
