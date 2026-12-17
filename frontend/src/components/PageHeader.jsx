import { BackIcon } from './Icons';

// The heading of a page or card, with an optional back arrow and buttons on the right.
// Pass `page` when it heads a whole page, outside any card.
export default function PageHeader({ title, onBack, page, children }) {
  return (
    <div className={page ? 'toolbar page-toolbar' : 'toolbar'}>
      <div className="toolbar-title">
        {onBack && (
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Back" title="Back">
            <BackIcon />
          </button>
        )}
        <h2>{title}</h2>
      </div>
      {children && <div className="toolbar-actions">{children}</div>}
    </div>
  );
}
