// A small button that shows only an icon. The label is read by screen readers and shown on hover.
// The click stops at the button, so a button inside a clickable table row does not also click the row.
export default function IconButton({ label, onClick, danger, children }) {
  return (
    <button
      type="button"
      className={danger ? 'icon-btn icon-btn-danger' : 'icon-btn'}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
