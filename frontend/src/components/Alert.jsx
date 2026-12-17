export default function Alert({ alert, onClose }) {
  if (!alert) return null;

  return (
    <div className={`alert alert-${alert.type}`}>
      <span>{alert.text}</span>
      <button className="link" onClick={onClose}>×</button>
    </div>
  );
}
