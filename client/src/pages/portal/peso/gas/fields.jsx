// Input helpers for one formData section, shared by the gas cylinder tabs
export function sectionFields(section, { formData, updateSection, isSubmitted }) {
  const data = formData[section] || {};
  const set = (key, val) => updateSection(section, { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });
  const radios = (key, options) => (
    <div className="flex flex-wrap gap-6 pt-2">
      {options.map(o => (Array.isArray(o) ? o : [o, o])).map(([v, l]) => (
        <label key={v} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="radio" checked={data[key] === v} onChange={() => set(key, v)} disabled={isSubmitted} /> {l}
        </label>
      ))}
    </div>
  );
  return { data, set, d, radios };
}

export const missingFields = (data, required) => required.filter(([k]) => !data[k]).map(([, l]) => l);

export const Warning = ({ children }) => (
  <div className="bg-yellow-50 border border-yellow-300 rounded px-4 py-3 text-xs text-yellow-800">⚠ {children}</div>
);
