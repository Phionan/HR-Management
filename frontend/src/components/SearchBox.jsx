// A search field for filtering a list as you type.
export default function SearchBox({ value, onChange, placeholder }) {
  return (
    <input
      type="search"
      className="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
}

// True when every word of the query appears in at least one of the values, ignoring case,
// so "jane fin" finds Jane in Finance.
export function matchesSearch(query, values) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = values.filter(Boolean).join(' ').toLowerCase();
  return words.every((word) => text.includes(word));
}
