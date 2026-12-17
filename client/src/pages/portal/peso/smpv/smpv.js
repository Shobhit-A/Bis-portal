// SMPV(U) Rules, 2016 — licence in Form LS-1A / LS-1B / LS-1C to store compressed gas in pressure vessels.
// Sources: PESO "SOP for granting approval / licenses under the SMPV(U) Rules, 2016" (2 Dec 2024), its document table
// (which document goes with which transaction), Form AS-1, rules 46, 47, 51, 53-55 and Schedule I, and the PESO SMPV FAQ (Aug 2024).
const app = (formData) => formData.application || {};
export const isSmpv = (formData) => app(formData).category === 'smpv';

// SOP page 3: purpose decides the licence form
export const PURPOSES = [
  ['end_use', 'Storage of compressed gas for own use', 'LS-1A'],
  ['cylinder_filling', 'Storage of compressed gas for filling gas cylinders', 'LS-1A'],
  ['generation', 'Generation of compressed gas and filling in tankers, cylinders or own use', 'LS-1A'],
  ['lpg_bottling', 'Storage of LPG for filling cylinders (LPG bottling plant)', 'LS-1A'],
  ['auto_lpg', 'Storage and dispensing of Auto LPG (Auto LPG station)', 'LS-1B'],
  ['lng', 'Storage of LNG for dispensing as LNG / LCNG automotive fuel', 'LS-1C'],
];
export const licenceForm = (formData) => (PURPOSES.find(([k]) => k === app(formData).smpvPurpose) || [])[2] || '';
export const isDispensing = (formData) => ['auto_lpg', 'lng'].includes(app(formData).smpvPurpose);

// SOP page 3, transactions a client starts. Endorsement is done by PESO after its inspection; surrender is not offered here.
export const TYPES = [
  ['prior', 'Prior approval of plans (new premises, before construction)'],
  ['grant', 'Grant of licence (after prior approval and construction)'],
  ['renewal', 'Renewal of licence'],
  ['prior_amendment', 'Prior approval for changes to licensed premises'],
  ['amendment', 'Amendment of licence (after approved changes are made)'],
  ['transfer', 'Transfer of licence to a new owner'],
];
const type = (formData) => app(formData).smpvType;
export const isPrior = (formData) => type(formData) === 'prior';
export const isRenewal = (formData) => type(formData) === 'renewal';
// Every transaction except prior approval works on an existing licence; grant works on the prior approval instead
export const hasLicence = (formData) => !!type(formData) && !['prior', 'grant'].includes(type(formData));
export const isAlteration = (formData) => ['prior_amendment', 'amendment'].includes(type(formData));

export const STATUSES = ['Company', 'Partnership firm', 'Proprietorship / Individual', 'Society'];

// Gas and vessel tables (Form AS-1 items 5 to 7). NATURES[0] is the only nature that needs no District Authority NOC (rule 47(1)).
export const NATURES = ['Non-flammable, non-toxic, non-corrosive', 'Flammable', 'Toxic', 'Corrosive', 'Toxic and corrosive', 'Flammable and toxic'];
export const gasCols = (formData) => [
  { key: 'gas', label: 'Gas (chemical name) *', placeholder: 'e.g. Liquid Oxygen' },
  { key: 'nature', label: 'Nature *', type: 'select', options: NATURES },
  { key: 'quantity', label: hasLicence(formData) ? 'Quantity after this application (MT) *' : 'Quantity to be stored (MT) *' },
  ...(hasLicence(formData) ? [{ key: 'existing', label: 'Quantity stored now (MT) *' }] : []),
];
export const VESSEL_STATUS = ['Existing', 'New', 'To be removed'];
export const vesselCols = (formData) => [
  { key: 'vesselNo', label: 'Vessel ID / No *' },
  { key: 'gas', label: 'Gas *' },
  { key: 'capacity', label: 'Water Capacity (litres) *' },
  { key: 'installation', label: 'Installation *', type: 'select', options: ['Above ground', 'Underground', 'Mounded', 'Vacuum insulated (cryogenic)'] },
  { key: 'designCode', label: 'Design Code *', placeholder: 'e.g. ASME Sec VIII Div 1' },
  { key: 'designPressure', label: 'Design Pressure (kg/cm²) *' },
  { key: 'fabricator', label: 'Fabricator' },
  ...(isPrior(formData) ? [] : [{ key: 'status', label: 'Status *', type: 'select', options: VESSEL_STATUS }]),
];
export const rows = (formData, key) => (formData.smpvstore?.[key] || []).filter(r => Object.values(r).some(Boolean));
const num = (v) => (/^\d+(\.\d+)?$/.test(String(v ?? '').trim()) ? Number(v) : NaN);
export const isNumber = (v) => !Number.isNaN(num(v));
const kept = (formData) => rows(formData, 'vessels').filter(v => v.status !== 'To be removed');
export const totalCapacity = (formData) => kept(formData).reduce((n, v) => n + (isNumber(v.capacity) ? num(v.capacity) : 0), 0);
const hazardous = (formData) => rows(formData, 'gases').filter(g => g.nature && g.nature !== NATURES[0]);
export const needsNoc = (formData) => hazardous(formData).length > 0;
// Rule 46(1): flammable or toxic gas above 50 MT in all, or a vessel above 100 m³ — 500 m site plan and HAZOP
export const isMajor = (formData) => {
  const risky = hazardous(formData).filter(g => /Flammable|Toxic/.test(g.nature));
  if (!risky.length) return false;
  const tonnes = risky.reduce((n, g) => n + (isNumber(g.quantity) ? num(g.quantity) : 0), 0);
  return tonnes > 50 || kept(formData).some(v => num(v.capacity) > 100000);
};

// Schedule I. A(a)/(b): Rs 5,000 up to 5,000 litres, then Rs 2,500 per 1,000 litres or part, at most Rs 50,000.
// Rule 55(7): renewal costs the licence fee for every 12 months. B: prior approval / alteration 2,000, amendment / transfer 1,000.
// Keep in step with smpvFee in server/src/services/excelExport.js.
export const capacityFee = (litres) => (!litres ? 0 : litres <= 5000 ? 5000 : Math.min(50000, 5000 + 2500 * Math.ceil((litres - 5000) / 1000)));
export const validYears = (years) => /^[1-5]$/.test(String(years || ''));
// Rule 55(7) provisos and 55(8): double the first year's fee up to 3 months late, then one year's fee more for every 3 months or part,
// and no renewal at all once a year has passed
export const lateness = (expiry, now = new Date()) => {
  if (!expiry) return { months: 0 };
  const end = new Date(`${expiry}T23:59:59`);
  if (now <= end) return { months: 0 };
  let quarters = 0;
  const step = new Date(end);
  while (step < now) { step.setMonth(step.getMonth() + 3); quarters++; }
  const yearLater = new Date(end);
  yearLater.setFullYear(yearLater.getFullYear() + 1);
  return { quarters, lapsed: now > yearLater };
};
export const smpvFee = (formData, now = new Date()) => {
  const t = type(formData);
  if (t === 'prior' || t === 'prior_amendment') return 2000;
  if (t === 'amendment' || t === 'transfer') return 1000;
  const yearFee = capacityFee(totalCapacity(formData));
  const { years } = formData.smpvfee || {};
  const expiry = app(formData).licenceExpiry;
  if (!yearFee || !validYears(years)) return 0;
  if (t === 'grant') return yearFee * Number(years);
  if (t !== 'renewal') return 0;
  const { quarters, lapsed } = lateness(expiry, now);
  if (lapsed) return 0;
  if (!quarters) return yearFee * Number(years);
  return quarters === 1 ? yearFee * (Number(years) + 1) : yearFee * Number(years) + yearFee * quarters;
};

// fieldKeys start with the tab key, so the admin view groups each upload under its tab
export const APP_DOCS = [
  ['application_covering_letter', 'Covering letter to the Chief Controller of Explosives'],
  ['application_signed_form', 'Application in Form AS-1, signed, with name and designation below the signature'],
];
export const PRIOR_APPROVAL = ['application_prior_approval', 'PESO prior approval letter with the approved plans'];
export const LICENCE = ['application_licence', 'Original licence with the approved plans attached'];
export const CONSENT = ['application_consent', 'Consent letter from the present licensee'];

const ALL = ['prior', 'grant', 'renewal', 'prior_amendment', 'amendment', 'transfer'];
const PLANS = ['prior', 'grant', 'prior_amendment', 'amendment', 'transfer'];
const COMPANY = {
  Company: [['smpvdocs_incorporation', 'Certificate of incorporation']],
  'Partnership firm': [['smpvdocs_partnership', 'Registered partnership deed'], ['smpvdocs_gst', 'GST certificate']],
  'Proprietorship / Individual': [['smpvdocs_pan', 'PAN card'], ['smpvdocs_gst', 'GST certificate']],
  Society: [['smpvdocs_society', 'Society registration certificate']],
};
// [doc, transactions it is needed for (SOP document table), extra condition]
const DOC_RULES = [
  [['smpvdocs_land', 'Registered lease deed / land allotment letter from a state industrial board or corporation, in the applicant\'s name'], ALL],
  [['smpvdocs_layout', 'Layout drawing to scale: licensed area marked, vessel positions, capacities, materials, ground and elevation views, valves, pumps and fire-fighting, with safety distances (rule 22)'], PLANS],
  [['smpvdocs_site_plan', 'Site plan of the surrounding area within 100 m of all facilities'], PLANS, (fd) => !isMajor(fd)],
  [['smpvdocs_site_plan', 'Site plan of the surrounding area within 500 m of all facilities (major installation)'], PLANS, isMajor],
  [['smpvdocs_pid', 'Piping and instrumentation diagram of the vessels and systems'], PLANS],
  [['smpvdocs_hazop', 'HAZOP study and risk analysis by a reputed agency'], PLANS, isMajor],
  [['smpvdocs_noc', 'No Objection Certificate from the District Authority, with the site plan it endorsed'], ['grant', 'amendment', 'transfer'], needsNoc],
  [['smpvdocs_srv', 'Safety relief valve test certificate (rule 18)'], ['grant', 'amendment', 'transfer']],
  [['smpvdocs_coc', 'Certificate of Control (rule 13) or hydro test certificate (rule 19) of every vessel'], ['grant', 'prior_amendment', 'amendment', 'transfer']],
  [['smpvdocs_safety', 'Certificate of safety of the premises (rule 33)'], ['grant', 'amendment', 'transfer']],
  [['smpvdocs_fab_approval', 'PESO fabrication drawing approval letter of every vessel'], ['grant', 'prior_amendment', 'amendment']],
  [['smpvdocs_fab_drawing', 'Fabrication drawing, signed by the applicant, fabricator and competent person'], ['grant', 'prior_amendment', 'amendment']],
  [['smpvdocs_undertaking', 'Undertaking signed by the applicant that the premises meet all provisions of the SMPV(U) Rules'], ['prior', 'grant', 'renewal', 'prior_amendment', 'amendment']],
  // SOP page 8: dispensing stations
  [['smpvdocs_supply', 'Firm agreement with the Auto LPG / LNG supplier'], ['prior', 'grant'], isDispensing],
  [['smpvdocs_marketing', 'Marketing rights for dispensing Auto LPG / LNG / LCNG in this district or area'], ['prior', 'grant'], isDispensing],
  [['smpvdocs_rating', 'Credit rating certificate under the Auto LPG Control Order'], ['prior', 'grant'], (fd) => app(fd).smpvPurpose === 'auto_lpg'],
];
export const companyDocs = (formData) => (PLANS.includes(type(formData)) ? COMPANY[app(formData).smpvStatus] || [] : []);
export const requiredDocs = (formData) => [
  ...companyDocs(formData),
  ...DOC_RULES.filter(([, when, cond]) => when.includes(type(formData)) && (!cond || cond(formData))).map(([doc]) => doc),
];
export const OTHER = ['smpvdocs_other', 'Any other document PESO has asked for'];
export const RECEIPT = ['smpvfee_receipt', 'Fee payment receipt (PESO online / NSWS)'];
