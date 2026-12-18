import { Icon } from './Icon';

interface NotFoundStateProps {
  routeLabel: string;
  onBackHome: () => void;
}

export function NotFoundState({ routeLabel, onBackHome }: NotFoundStateProps) {
  return (
    <div className="empty">
      <div className="empty-glyph">
        <Icon name="alert" />
      </div>
      <h3>404 — Route not mapped</h3>
      <p>
        The path <code>{routeLabel}</code> does not match any section, category, or entry in this
        archive.
      </p>
      <button type="button" className="btn btn-solid" onClick={onBackHome}>
        <Icon name="grid" />
        Return to Archive
      </button>
    </div>
  );
}
