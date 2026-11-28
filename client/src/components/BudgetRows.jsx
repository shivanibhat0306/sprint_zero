// Rows of the budget table: one group header, its categories, and an "Add category" row.
import { useState } from 'react';
import { centsToInput, formatCents, parseDollars } from '../lib/money.js';
import InlineInput from './InlineInput.jsx';

function Amount({ cents, testId, highlightNegative = false }) {
  const cls = highlightNegative && cents < 0 ? 'num negative' : 'num';
  return <td className={cls} data-testid={testId}>{formatCents(cents)}</td>;
}

// Click-to-edit Budgeted cell. Enter or blur saves; invalid input reverts.
function BudgetedCell({ category, onSave }) {
  const [editing, setEditing] = useState(false);

  function commit(text) {
    setEditing(false);
    const cents = parseDollars(text);
    if (cents === null || cents === category.budgeted) return; // revert / no change
    onSave(category, cents);
  }

  return (
    <td className="num budgeted-cell">
      {editing ? (
        <InlineInput
          initial={centsToInput(category.budgeted)}
          onCommit={commit}
          onCancel={() => setEditing(false)}
          commitOnBlur
          className="num"
          name="budgeted"
          aria-label={`Budgeted for ${category.name}`}
          data-testid={`budgeted-input-${category.name}`}
        />
      ) : (
        <button
          type="button"
          className="cell-btn"
          data-testid={`budgeted-${category.name}`}
          aria-label={`Budgeted for ${category.name}`}
          onClick={() => setEditing(true)}
        >
          {formatCents(category.budgeted)}
        </button>
      )}
    </td>
  );
}

function CategoryRow({ category, actions }) {
  const [renaming, setRenaming] = useState(false);

  return (
    <tr className="category-row" data-testid={`category-row-${category.name}`}>
      <td className="category-name">
        {renaming ? (
          <InlineInput
            initial={category.name}
            name="name"
            aria-label={`Rename ${category.name}`}
            onCommit={(name) => {
              setRenaming(false);
              if (name.trim() !== category.name) actions.renameCategory(category, name);
            }}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <div className="name-wrap">
            <span>{category.name}</span>
            <span className="row-actions">
              <button type="button" className="link-btn" onClick={() => setRenaming(true)}>Rename</button>
              <button type="button" className="link-btn danger" onClick={() => actions.deleteCategory(category)}>Delete</button>
            </span>
          </div>
        )}
      </td>
      <BudgetedCell category={category} onSave={actions.setBudgeted} />
      <Amount cents={category.spent} testId={`spent-${category.name}`} />
      <Amount cents={category.available} testId={`available-${category.name}`} highlightNegative />
    </tr>
  );
}

export default function BudgetGroup({ group, actions }) {
  const [adding, setAdding] = useState(false);

  return (
    <tbody>
      <tr className="group-row" data-testid={`group-row-${group.name}`}>
        <th scope="rowgroup">{group.name}</th>
        <Amount cents={group.budgeted} />
        <Amount cents={group.spent} />
        <Amount cents={group.available} highlightNegative />
      </tr>
      {group.categories.map((c) => (
        <CategoryRow key={c.id} category={c} actions={actions} />
      ))}
      <tr className="add-row">
        <td colSpan={4}>
          {adding ? (
            <InlineInput
              name="name"
              placeholder="New category name"
              aria-label={`New category in ${group.name}`}
              onCommit={(name) => {
                setAdding(false);
                if (name.trim()) actions.addCategory(group, name);
              }}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <button
              type="button"
              className="link-btn"
              data-testid={`add-category-${group.name}`}
              onClick={() => setAdding(true)}
            >
              Add category
            </button>
          )}
        </td>
      </tr>
    </tbody>
  );
}
