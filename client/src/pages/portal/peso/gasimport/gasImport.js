// Gas Cylinders Rules, 2016 — licence in Form D to import cylinders, valves and LPG regulators.
// Source: PESO Form B (the application), PESO "Guidelines for issuing of licenses under Gas Cylinders Rules, 2016"
// (Jan 2025) part I, rules 29-34, 51 and 54, Schedule V, and the PESO GCR FAQ (Aug 2024) part III.
const app = (formData) => formData.application || {};
export const isImport = (formData) => app(formData).category === 'gas_import';

// One product per application: PESO issues separate licences for cylinders and for valves (FAQ III)
export const PRODUCTS = ['Filled gas cylinders', 'Empty gas cylinders', 'Valves', 'LPG regulators'];
export const isFilled = (formData) => app(formData).importProduct === PRODUCTS[0];
export const isCylinder = (formData) => PRODUCTS.slice(0, 2).includes(app(formData).importProduct);
export const isAmendment = (formData) => app(formData).importType === 'amendment';

// Columns follow Form B item 3
const CYLINDER_COLS = [
  { key: 'quantity', label: 'Number of Cylinders *' },
  { key: 'spec', label: 'Cylinder Specification *', placeholder: 'e.g. ISO 9809-1' },
  { key: 'inspectedBy', label: 'Inspected & Tested By *' },
];
const CYLINDER_END = [
  { key: 'testDate', label: 'Last Hydraulic Test *', type: 'date' },
  { key: 'serials', label: 'Rotation / Serial Nos *', placeholder: 'e.g. A001 to A100' },
];
const FILLED_COLS = [
  { key: 'valveSpec', label: 'Valve Specification *' },
  { key: 'gas', label: 'Gas (true chemical name) *' },
  { key: 'pressure', label: 'Filling Pressure at 15°C' },
  { key: 'ratio', label: 'Filling Ratio' },
];
const PART_COLS = [
  { key: 'quantity', label: 'Quantity *' },
  { key: 'model', label: 'Type / Model *' },
  { key: 'spec', label: 'Specification *', placeholder: 'e.g. IS 3224' },
  { key: 'inspectedBy', label: 'Inspected & Tested By *' },
  { key: 'serials', label: 'Serial / Lot Nos' },
];
export const goodsCols = (formData) => {
  if (isFilled(formData)) return [...CYLINDER_COLS, ...FILLED_COLS, ...CYLINDER_END];
  if (isCylinder(formData)) return [...CYLINDER_COLS, { key: 'valveSpec', label: 'Valve Specification (if fitted)' }, ...CYLINDER_END];
  return PART_COLS;
};

export const isWhole = (n) => /^[1-9]\d*$/.test(String(n ?? '').trim());
export const filledRows = (formData) => (formData.importgoods?.items || []).filter(r => Object.values(r).some(Boolean));
export const totalQuantity = (formData) => filledRows(formData).reduce((n, r) => n + (isWhole(r.quantity) ? Number(r.quantity) : 0), 0);

// Schedule V, "Licence fees" item 1. Amendments: item 7 plus rule 54(2), the extra the amended licence would have cost.
// Keep in step with pesoImportFee in server/src/services/excelExport.js.
export const licenceFee = (cylinder, qty) => {
  if (!cylinder) return 1000;
  if (!qty) return 0;
  if (qty <= 100) return 2000;
  return 4000 + 4000 * Math.ceil(Math.max(0, qty - 500) / 500);
};
export const importFee = (formData) => {
  const { importProduct, importType, feePaid } = app(formData);
  if (!importProduct || !importType) return 0;
  const fee = licenceFee(isCylinder(formData), totalQuantity(formData));
  if (!isAmendment(formData)) return fee;
  return fee && isWhole(feePaid) ? 1000 + Math.max(0, fee - Number(feePaid)) : 0;
};

// fieldKeys start with the tab key, so the admin view groups each upload under its tab
export const APP_DOCS = [
  ['application_covering_letter', 'Covering letter explaining the reason for import'],
  ['application_signed_form', 'Application in Form B, signed by the applicant'],
];
export const EXISTING = ['application_existing_licence', 'Existing Form D import licence'];
export const PERMISSION = ['application_transport_permission', 'Government permission for import by air or land'];

const TEST_CERT = ['importgoods_test_certificates', "Manufacturer's test and inspection certificates for every lot"];
const FILLED_DOCS = [
  ['importgoods_filler_certificate', "Filler's certificate for these cylinders and gases"],
  ['importgoods_msds', 'MSDS of the gas in the cylinders'],
  ['importgoods_return_agreement', 'Agreement to return the empty cylinders to the country of origin'],
];
const PLI = ['importgoods_pli', 'Product liability insurance of the foreign manufacturer, covering India'];
export const goodsDocs = (formData) => (app(formData).importProduct ? [TEST_CERT, ...(isFilled(formData) ? FILLED_DOCS : [PLI])] : []);
// From PESO's older (2019) import page or implied by the FAQ, but not in the 2025 document list, so never blocking
export const GOODS_OPTIONAL = [
  ['importgoods_manufacturer_approval', 'PESO approval letter of the foreign manufacturer'],
  ['importgoods_distributor_agreement', 'Agreement or MOU with the foreign manufacturer'],
  ['importgoods_dgft', 'DGFT import licence (if your goods need one)'],
  ['importgoods_ods_noc', 'Environment Ministry NOC (only for ozone-depleting gases)'],
  ['importgoods_past_returns', 'Returns of goods imported under earlier licences'],
];

export const STORAGE_LICENCE = ['importstore_licence', 'Storage licence in Form F, or Form E & F'];
export const needsStorageLicence = (formData) => isFilled(formData) && formData.importstore?.hasLicence === 'Yes';
// Rule 29(3) asks these of anyone importing cylinders
export const SAFETY_DOCS = [
  ['importstore_infrastructure', 'Storage infrastructure and handling equipment details'],
  ['importstore_emergency_plan', 'Emergency action plan'],
  ['importstore_manpower', 'Qualified and trained technical manpower details'],
];
export const RECEIPT = ['importfee_receipt', 'Fee payment receipt (Bharatkosh / PESO online)'];
