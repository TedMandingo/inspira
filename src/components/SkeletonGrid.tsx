import type { ViewMode } from '../types/inspira';

interface SkeletonGridProps {
  viewMode: ViewMode;
}

const HEIGHTS = [170, 230, 150, 210, 190, 250, 160, 200];

export function SkeletonGrid({ viewMode }: SkeletonGridProps) {
  return (
    <div className={`masonry ${viewMode === 'list' ? 'list' : ''}`} aria-busy="true" aria-label="Loading archive">
      {HEIGHTS.map((height, idx) => (
        <div key={idx} className="skeleton-card">
          {viewMode === 'grid' && (
            <div className="skeleton-media skeleton-shimmer" style={{ height }} />
          )}
          <div className="skeleton-line skeleton-shimmer" />
          <div className="skeleton-line short skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}
