import type { ActivityLogEntry, StorageStats } from '../types/inspira';
import { formatBytes } from '../utils/validation';
import { Icon } from './Icon';

interface ConsoleDrawerProps {
  open: boolean;
  logs: ActivityLogEntry[];
  stats: StorageStats;
  onClose: () => void;
  onReloadDB: () => void;
  onRequestResetDemo: () => void;
  onRequestClearArchive: () => void;
  onClearLogs: () => void;
}

export function ConsoleDrawer({
  open,
  logs,
  stats,
  onClose,
  onReloadDB,
  onRequestResetDemo,
  onRequestClearArchive,
  onClearLogs,
}: ConsoleDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="overlay drawer-overlay on"
      role="dialog"
      aria-modal="true"
      aria-labelledby="console-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="modal-head">
          <h2 id="console-drawer-title">Archive Console & Storage</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close console">
            <Icon name="close" />
          </button>
        </div>

        <div className="drawer-body">
          <div>
            <div className="sb-label" style={{ paddingLeft: 0 }}>
              IndexedDB Diagnostics
            </div>
            <div className="diag-grid">
              <div className="diag-box">
                <div className="k">Entries</div>
                <div className="v">{stats.entryCount}</div>
              </div>
              <div className="diag-box">
                <div className="k">Custom Cats</div>
                <div className="v">{stats.customCategoryCount}</div>
              </div>
              <div className="diag-box">
                <div className="k">Stored Blobs</div>
                <div className="v">{stats.blobCount}</div>
              </div>
              <div className="diag-box">
                <div className="k">Media Footprint</div>
                <div className="v">{formatBytes(stats.blobBytes)}</div>
              </div>
            </div>
          </div>

          <div>
            <div className="sb-label" style={{ paddingLeft: 0 }}>
              Archive Actions
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={onReloadDB}>
                <Icon name="refresh" />
                Reload IndexedDB
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onRequestResetDemo}>
                Reset Demo Archive
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={onRequestClearArchive}>
                <Icon name="trash" />
                Clear Archive
              </button>
            </div>
          </div>

          <div>
            <div className="sb-label" style={{ paddingLeft: 0 }}>
              <span>Session Log ({logs.length})</span>
              {logs.length > 0 && (
                <button type="button" className="filter-reset-pill" onClick={onClearLogs}>
                  Clear
                </button>
              )}
            </div>
            {logs.length === 0 ? (
              <div className="log-row">No actions recorded in this session yet.</div>
            ) : (
              <div className="log-list">
                {logs.map((entry) => (
                  <div
                    key={entry.id}
                    className={`log-row ${entry.level === 'warn' ? 'warn' : ''}`}
                  >
                    <div className="log-meta">
                      <span className="log-action">{entry.action}</span>
                      <span>{new Date(entry.timestamp).toTimeString().slice(0, 8)}</span>
                    </div>
                    <div>{entry.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
