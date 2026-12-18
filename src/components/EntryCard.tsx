import { useEffect, useState } from 'react';
import type { Category, InspirationItem } from '../types/inspira';
import { dbGetBlob } from '../utils/db';
import { getDomain, isSafeDisplayUrl, parseVideoUrl } from '../utils/validation';
import { Icon } from './Icon';

interface EntryCardProps {
  item: InspirationItem;
  index: number;
  category: Category;
  onOpenDetail: (item: InspirationItem) => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (item: InspirationItem) => void;
  onDelete: (item: InspirationItem) => void;
  onSelectTag: (tag: string) => void;
}

export function EntryCard({
  item,
  index,
  category,
  onOpenDetail,
  onToggleFavorite,
  onEdit,
  onDelete,
  onSelectTag,
}: EntryCardProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [brokenImage, setBrokenImage] = useState(false);

  useEffect(() => {
    setBrokenImage(false);
    if (!item.blobId) {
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
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [item.blobId, item.url]);

  const num = String(index + 1).padStart(2, '0');
  const isText = item.type === 'text';

  const renderMedia = () => {
    if (item.type === 'image') {
      const imgSrc = item.blobId ? blobUrl : isSafeDisplayUrl(item.url) ? item.url : null;
      if (imgSrc && !brokenImage) {
        return (
          <div className="card-media">
            <img
              src={imgSrc}
              alt={`${item.title || 'Inspiration'} (${category.name})`}
              loading="lazy"
              onError={() => setBrokenImage(true)}
            />
          </div>
        );
      }
      return (
        <div className="card-media">
          <div className="type-banner">
            <Icon name="image" />
            <span>{brokenImage ? 'Unavailable' : item.blobId ? 'Loading media' : 'Image'}</span>
          </div>
        </div>
      );
    }

    if (item.type === 'video') {
      if (item.blobId && blobUrl) {
        return (
          <div className="card-media">
            <video src={blobUrl} muted preload="metadata" playsInline />
          </div>
        );
      }
      const embed = parseVideoUrl(item.url);
      if (embed?.kind === 'youtube' || embed?.kind === 'vimeo') {
        return (
          <div className="card-media">
            <iframe
              src={embed.embedUrl}
              title={item.title || 'Embedded video'}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        );
      }
      if (embed?.kind === 'video') {
        return (
          <div className="card-media">
            <video src={embed.src} muted preload="metadata" playsInline />
          </div>
        );
      }
      return (
        <div className="card-media">
          <div className="type-banner">
            <Icon name="video" />
            <span>Video</span>
          </div>
        </div>
      );
    }

    if (item.type === 'link') {
      return (
        <div className="card-media">
          <div className="type-banner">
            <Icon name="link" />
            <span>{getDomain(item.url) || 'Link'}</span>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <article
      className="card"
      tabIndex={0}
      onClick={() => onOpenDetail(item)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpenDetail(item);
        }
      }}
    >
      {renderMedia()}
      {!isText && <span className="card-num">{num}</span>}
      {!isText && <span className="card-type-chip">{item.type}</span>}

      {isText ? (
        <div className="card-note">
          <span className="quote-mark">/</span>
          <div className="card-title">{item.title || 'Untitled idea'}</div>
          {item.description && (
            <div className="card-desc" style={{ marginTop: 6 }}>
              {item.description}
            </div>
          )}
        </div>
      ) : (
        <div className="card-body">
          <div className="card-title">{item.title || 'Untitled'}</div>
          {item.description && <div className="card-desc">{item.description}</div>}
        </div>
      )}

      {item.tags.length > 0 && (
        <div className="card-tags">
          {item.tags.slice(0, 3).map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-chip"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTag(tag);
              }}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {item.type === 'link' && item.url && (
        <div className="card-strip">
          <Icon name="link" />
          <span>{item.url.replace(/^https?:\/\//, '')}</span>
        </div>
      )}

      <div className="card-foot">
        <span className="card-cat">{category.name}</span>
        <div className="card-actions">
          <button
            type="button"
            className={`act ${item.favorite ? 'on' : ''}`}
            title={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
          >
            <Icon name="heart" />
          </button>
          <button
            type="button"
            className="act"
            title="Edit"
            aria-label={`Edit ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(item);
            }}
          >
            <Icon name="pencil" />
          </button>
          <button
            type="button"
            className="act"
            title="Delete"
            aria-label={`Delete ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item);
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
    </article>
  );
}
