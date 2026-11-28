// A small text input that commits on Enter and cancels on Escape.
// commitOnBlur: also commit when focus leaves (used for budget cells).
import { useRef, useState } from 'react';

export default function InlineInput({ initial = '', onCommit, onCancel, commitOnBlur = false, className = '', ...rest }) {
  const [value, setValue] = useState(initial);
  const done = useRef(false); // stops Enter + blur from both firing

  function finish(commit) {
    if (done.current) return;
    done.current = true;
    if (commit) onCommit(value);
    else onCancel();
  }

  return (
    <input
      autoFocus
      className={`inline-input ${className}`}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finish(true);
        } else if (e.key === 'Escape') {
          finish(false);
        }
      }}
      onBlur={() => finish(commitOnBlur)}
      {...rest}
    />
  );
}
