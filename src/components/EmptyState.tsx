import { Icon } from './Icon';

interface EmptyStateProps {
  hasAnyItems: boolean;
  onCreateFirst: () => void;
  onResetFilters: () => void;
}

export function EmptyState({ hasAnyItems, onCreateFirst, onResetFilters }: EmptyStateProps) {
  return (
    <div className="empty">
      <div className="empty-glyph">
        <Icon name="plus" />
      </div>
      <h3>{hasAnyItems ? 'No matches in this view' : 'Nothing mapped yet'}</h3>
      <p>
        {hasAnyItems
          ? 'Nothing here matches that filter or search. Try another category, or clear the query.'
          : 'Start with anything that caught your eye — a screenshot, a link, a half-formed idea. It all belongs here.'}
      </p>
      {hasAnyItems ? (
        <button type="button" className="btn btn-outline" onClick={onResetFilters}>
          <Icon name="refresh" />
          Reset filters
        </button>
      ) : (
        <button type="button" className="btn btn-solid" onClick={onCreateFirst}>
          <Icon name="plus" />
          Capture the first one
        </button>
      )}
    </div>
  );
}
