// Gas Cylinders Rules, 2016 — approval to manufacture valves and regulators.
// Source: PESO "Guidelines for issuing of licenses under Gas Cylinders Rules, 2016" (Jan 2025), part II,
// Schedules III and V, and the PESO GCR FAQ (Aug 2024). Site address fields: PESO online FORM FV screen.
export const isGas = (formData) => formData.application?.category === 'gas_cylinders';

export const PRODUCTS = ['Valve', 'Regulator'];
export const isValve = (formData) => isGas(formData) && formData.application?.gasProduct === 'Valve';
export const TYPES = ['New manufacturing unit', 'New design', 'Change in approved design', 'Revalidation'];
export const isForeign = (formData) => formData.application?.origin === 'imported';
export const isReval = (formData) => formData.application?.gasType === 'Revalidation';
export const isNewUnit = (formData) => formData.application?.gasType === 'New manufacturing unit';

// Schedule V, "Fees other than licence fees", items 2 (Indian) and 3 (foreign). Revalidation is per 12 months.
// The last three foreign amounts are misaligned in PESO's PDF, so staff must confirm them before payment.
// Keep in step with PESO_GAS_FEES in server/src/services/excelExport.js.
const FEES = {
  'New manufacturing unit': [10000, 650000],
  'New design': [2000, 65000],
  'Change in approved design': [1000, 13000],
  Revalidation: [2000, 32500],
};
export const validYears = (years) => /^([1-9]|10)$/.test(String(years || ''));
export const gasFee = (formData) => {
  const { gasType, origin } = formData.application || {};
  if (!FEES[gasType] || !origin) return 0;
  const fee = FEES[gasType][origin === 'imported' ? 1 : 0];
  if (gasType !== 'Revalidation') return fee;
  const { years } = formData.revalidation || {};
  return validYears(years) ? fee * Number(years) : 0;
};

// Rule 55(7) per PESO's FAQ: late fee after expiry, and no extension at all once a year has passed
export const expiryStatus = (expiry, now = new Date()) => {
  if (!expiry) return null;
  const end = new Date(`${expiry}T23:59:59`);
  if (now <= end) return null;
  const yearLater = new Date(end);
  yearLater.setFullYear(yearLater.getFullYear() + 1);
  return now > yearLater ? 'lapsed' : 'late';
};

// fieldKeys start with the tab key, so the admin view groups each upload under its tab
export const APP_DOCS = [
  ['application_covering_letter', 'Covering letter to the Chief Controller of Explosives'],
  ['application_signed_form', 'Schedule III particulars, signed by the authorised person'],
];
export const PREVIOUS = ['application_previous_approval', 'Previous PESO approval letter and approved drawing'];

export const MFG_DOCS = [
  ['manufacturing_test_proforma', 'Proforma of records for the tests carried out'],
  ['manufacturing_certificate_proforma', 'Proforma of the test and inspection certificate issued by the inspecting authority'],
];
export const ISO = ['manufacturing_iso', 'ISO or equivalent certificate'];
export const MFG_EXTRA = ['manufacturing_details', 'Manufacturing details as a separate file'];

export const DESIGN_DOCS = [
  ['design_drawings', 'Design drawings, signed and stamped by BIS / third-party inspection agency'],
  ['design_calculations', 'Design calculations, endorsed by BIS / third-party inspection agency'],
];
export const DESIGN_CERT = ['design_test_certificate', 'Test and inspection certificate from the inspecting authority (Schedule II)'];

export const FIRM_TYPES = ['Company', 'Partnership firm', 'Other'];
const SITE_DOCS = [
  ['sitedocs_site_plan', 'Site plan (structures within 100 m, full address, approach road, landmark)'],
  ['sitedocs_layout_plan', 'Layout plan to scale (plot area, boundaries, manufacturing and testing facilities)'],
  ['sitedocs_land', 'Land documents: registered sale deed or lease deed in the company name'],
  ['sitedocs_possession', 'Undertaking of legal possession of the land'],
  ['sitedocs_occupier', 'Nomination of occupier'],
];
const CONSTITUTION = {
  Company: ['sitedocs_constitution', 'Certificate of incorporation'],
  'Partnership firm': ['sitedocs_constitution', 'Registered partnership deed'],
  Other: ['sitedocs_constitution', 'Proof of business constitution'],
};
export const siteDocs = (formData) => [...SITE_DOCS, CONSTITUTION[formData.sitedocs?.firmType]].filter(Boolean);

export const FOREIGN_DOCS = [
  ['foreign_agreement', 'Agreement between the manufacturer and the Indian importer / distributor'],
  ['foreign_track_record', 'Proof of track record, 10 years of manufacturing experience and market share'],
  ['foreign_liability', 'Product liability insurance certificate'],
  ['foreign_photos', 'Photographs of the manufacturing and testing facilities'],
  ['foreign_supply_record', 'Export and domestic supplies made in the last 10 years'],
];

// Rule 55(9)
export const REVAL_DOCS = [
  ['revalidation_request', 'Revalidation request on company letterhead, signed by the authorised signatory'],
  ['revalidation_production', 'Manufacturing report / testing records for the entire validity period'],
  ['revalidation_iso', 'Valid ISO certificate covering the entire validity period'],
  ['revalidation_undertaking', 'Undertaking of no change in organisation and technical manpower'],
];
export const RECEIPT = ['gasfee_receipt', 'Fee payment receipt (Bharatkosh / PESO online)'];
