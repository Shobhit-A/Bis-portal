// Label on the left, answer on the right, as on the BIS CRS portal's Organization Registration page
export default function LabelRow({ label, required, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[13rem_1fr] sm:items-center gap-x-6 gap-y-1">
      <label className="text-sm text-gray-700 sm:text-right">
        {label}{required && <span className="required"> *</span>}
      </label>
      <div>{children}</div>
    </div>
  );
}
