import { SKIN_SESSION_FIELDS } from "./skin";

export default function SkinFields({ value = {}, onChange }) {
  const choose = (field, option) => {
    if (!field.multi) {
      onChange({ ...value, [field.key]: value[field.key] === option ? "" : option });
      return;
    }
    const current = value[field.key] || [];
    onChange({
      ...value,
      [field.key]: current.includes(option) ? current.filter((item) => item !== option) : [...current, option]
    });
  };

  return (
    <div className="skin-fields">
      {SKIN_SESSION_FIELDS.map((field) => (
        field.text ? (
          <label key={field.key} className="posture-field">
            {field.label}
            <textarea
              rows={2}
              value={value[field.key] || ""}
              onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}
            />
          </label>
        ) : (
          <div key={field.key} className="skin-field" role="group" aria-label={field.label}>
            <span>{field.label}</span>
            <div className="posture-chips">
              {field.options.map((option) => {
                const selected = field.multi ? (value[field.key] || []).includes(option) : value[field.key] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    className={selected ? "is-selected" : ""}
                    onClick={() => choose(field, option)}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        )
      ))}
    </div>
  );
}
