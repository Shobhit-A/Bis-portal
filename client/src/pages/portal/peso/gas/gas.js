// Gas Cylinders Rules, 2016 — approval to manufacture valves, regulators and cylinders.
// Source: PESO "Guidelines for issuing of licenses under Gas Cylinders Rules, 2016" (Jan 2025), part II,
// Schedules III and V, and the PESO GCR FAQ (Aug 2024). Site address fields: PESO online FORM FV screen.
// Regulator fields, documents and upload limit: PESO circular C.VIII(3)125/Circular/GCR (14 Nov 2024), help guide screens.
// Cylinder fields and upload limit: PESO circular C.VIII(3)125/Circular/GCR (13 May 2026), help guide screens.
export const isCylinderUnit = (formData) => formData.application?.category === 'gas_cylinder_units';
export const isGas = (formData) => formData.application?.category === 'gas_cylinders' || isCylinderUnit(formData);

export const PRODUCTS = ['Valve', 'Regulator'];
export const isValve = (formData) => formData.application?.category === 'gas_cylinders' && formData.application?.gasProduct === 'Valve';
export const isRegulator = (formData) => formData.application?.category === 'gas_cylinders' && formData.application?.gasProduct === 'Regulator';
export const TYPES = ['New manufacturing unit', 'New design', 'Change in approved design', 'Revalidation'];
export const isForeign = (formData) => formData.application?.origin === 'imported';
export const isReval = (formData) => formData.application?.gasType === 'Revalidation';
// PESO's online system has no record of an approval issued on paper, so revalidating one means entering everything again
export const ISSUED = ["Online, through PESO's system", 'Manually, on paper'];
export const asksIssued = (formData) => isReval(formData) && (isRegulator(formData) || (isCylinderUnit(formData) && !isForeign(formData)));
export const isManualReval = (formData) => asksIssued(formData) && formData.application?.approvalIssued === ISSUED[1];
export const needsFullDetails = (formData) => isGas(formData) && (!isReval(formData) || isManualReval(formData));
// Largest PDF in MB that PESO's online module takes; 0 = no PDF-only rule known. Foreign cylinder makers do not use the online module.
export const pdfLimit = (formData) => (isValve(formData) || isRegulator(formData) ? 5 : isCylinderUnit(formData) && !isForeign(formData) ? 1 : 0);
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
export const usedDesigns = (formData) => (formData.design?.items || []).filter(r => Object.values(r).some(Boolean));
export const validYears = (years) => /^([1-9]|10)$/.test(String(years || ''));
export const gasFee = (formData) => {
  const { gasType, origin } = formData.application || {};
  if (!FEES[gasType] || !origin) return 0;
  const fee = FEES[gasType][origin === 'imported' ? 1 : 0];
  // PESO's regulator guide shows Rs 12,000 for a new approval with one drawing, read here as the unit fee plus the new-design fee per drawing
  if (gasType === 'New manufacturing unit' && origin === 'indian' && isRegulator(formData)) return fee + FEES['New design'][0] * Math.max(1, usedDesigns(formData).length);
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
// ISO is on PESO's compulsory list for Indian cylinder units; for the rest only if they are certified
export const isoNeeded = (formData) => (isCylinderUnit(formData) && !isForeign(formData)) || formData.manufacturing?.isoCertified === 'Yes';
export const MFG_EXTRA = ['manufacturing_details', 'Manufacturing details as a separate file'];

export const DESIGN_DOCS = [
  ['design_drawings', 'Design drawings, signed and stamped by BIS / third-party inspection agency'],
  ['design_calculations', 'Design calculations, endorsed by BIS / third-party inspection agency'],
];
export const DESIGN_CERT = ['design_test_certificate', 'Test and inspection certificate from the inspecting authority (Schedule II)'];

// PESO's "Drawing Details" screen, shown there for a seamless cylinder. `seamless` fields may not apply to other types, so they are
// required only for seamless. PESO's full type list is not published: the types below follow the Rules.
// Keep in step with PESO_CYLINDER_ROWS in server/src/services/excelExport.js.
const CYLINDER_TYPES = ['Seamless', 'Welded (other than LPG)', 'LPG', 'Composite', 'Cryogenic', 'Dissolved acetylene', 'Other'];
export const CYLINDER_FIELDS = [
  { key: 'cylinderType', label: 'Cylinder Type', options: CYLINDER_TYPES, required: true },
  { key: 'subcategory', label: 'Subcategory', hint: 'e.g. Seamless Steel Cylinder', required: true },
  { key: 'gas', label: 'Gas', required: true },
  { key: 'standard', label: 'Cylinder Specification', hint: 'e.g. IS 7285 (Part 1) 2018', required: true },
  { key: 'valveSpec', label: 'Valve Specification', hint: 'e.g. IS 3224', required: true },
  { key: 'material', label: 'Material Specification', required: true },
  { key: 'drawingNo', label: 'Drawing No', required: true },
  { key: 'drawingDate', label: 'Drawing Date', type: 'date', required: true },
  { key: 'internalDia', label: 'Internal Diameter (mm)', type: 'number', required: true },
  { key: 'length', label: 'Length (mm)', type: 'number', required: true },
  { key: 'waterCapacity', label: 'Water Capacity (litre)', type: 'number', required: true },
  { key: 'designPressure', label: 'Design Pressure (MPa)', type: 'number', required: true },
  { key: 'testPressure', label: 'Test Pressure (MPa)', type: 'number', required: true },
  { key: 'fillingPressure', label: 'Filling Pressure', hint: 'With the unit. Write NA if it does not apply to this gas', required: true },
  { key: 'fillingRatio', label: 'Filling Ratio', hint: 'Write NA if it does not apply to this gas', required: true },
  { key: 'minThickness', label: 'Minimum Calculated Thickness (mm)', type: 'number', required: true },
  { key: 'nominalThickness', label: 'Nominal / Finished Thickness (mm)', type: 'number' },
  { key: 'yieldMin', label: 'Yield Strength, minimum (MPa)', type: 'number', required: true },
  { key: 'yieldMax', label: 'Yield Strength, maximum (MPa)', type: 'number', required: true },
  { key: 'tensileMin', label: 'Tensile Strength, minimum (MPa)', type: 'number', required: true },
  { key: 'tensileMax', label: 'Tensile Strength, maximum (MPa)', type: 'number', required: true },
  { key: 'yieldRatio', label: 'Yield / Tensile Ratio', type: 'number', seamless: true },
  { key: 'quenchMin', label: 'Quenching Temperature, minimum (°C)', type: 'number', seamless: true },
  { key: 'quenchMax', label: 'Quenching Temperature, maximum (°C)', type: 'number', seamless: true },
  { key: 'temperMin', label: 'Tempering Temperature, minimum (°C)', type: 'number', seamless: true },
  { key: 'temperMax', label: 'Tempering Temperature, maximum (°C)', type: 'number', seamless: true },
  { key: 'hardnessMin', label: 'Hardness, minimum (BHN)', type: 'number', seamless: true },
  { key: 'hardnessMax', label: 'Hardness, maximum (BHN)', type: 'number', seamless: true },
  { key: 'colourBody', label: 'Body Colour', required: true },
  { key: 'colourShoulder', label: 'Shoulder Colour' },
  { key: 'colourBand', label: 'Band Colour' },
  { key: 'userIndustry', label: 'User Industry, name and address', hint: 'Company that will use the cylinders', required: true },
];
export const cylinderRequired = (field, row) => !!field.required || (!!field.seamless && row.cylinderType === 'Seamless');
const RANGES = [['yield', 'Yield Strength'], ['tensile', 'Tensile Strength'], ['quench', 'Quenching Temperature'], ['temper', 'Tempering Temperature'], ['hardness', 'Hardness']];
export const cylinderMissing = (formData) => {
  const rows = formData.design?.cylinders?.length ? formData.design.cylinders : [{}];
  return rows.flatMap((row, i) => [
    ...CYLINDER_FIELDS.filter(f => cylinderRequired(f, row) && !String(row[f.key] ?? '').trim()).map(f => f.label),
    ...RANGES.filter(([k]) => row[`${k}Min`] && row[`${k}Max`] && Number(row[`${k}Min`]) > Number(row[`${k}Max`])).map(([, l]) => `${l} (minimum is above maximum)`),
  ].map(l => `Design ${i + 1}: ${l}`));
};
export const INSPECTION = ['BIS marking scheme', 'Third-party inspection agency'];
export const inspectionMissing = ({ inspection, bisLicenceNo, bisName } = {}) => [
  ...(inspection ? [] : ['Who inspects the cylinders?']),
  ...(inspection === INSPECTION[0] && !bisLicenceNo ? ['BIS License No'] : []),
  ...(inspection === INSPECTION[0] && !bisName ? ['BIS Name'] : []),
];
export const CYLINDER_LOGOS = [
  ['design_user_logo', 'Logo of the user industry'],
  ['design_cylinder_logo', 'Cylinder logo'],
];

// PESO's "Organisational Setup Manpower Details" screen. Date of birth and gender are asked only on the online (Indian) form.
export const peopleCols = (formData) => [
  { key: 'engagedIn', label: 'Engaged in *', type: 'select', options: ['Manufacture of Cylinders', 'Inspection of Cylinders'] },
  { key: 'name', label: 'Name *' },
  { key: 'designation', label: 'Designation *' },
  ...(isForeign(formData) ? [] : [
    { key: 'dob', label: 'Date of Birth *', type: 'date' },
    { key: 'gender', label: 'Gender *', type: 'select', options: ['Male', 'Female', 'Trans'] },
  ]),
  { key: 'qualification', label: 'Qualification *' },
  { key: 'extraQualification', label: 'Additional Qualification' },
  { key: 'experience', label: 'Experience (Years) *' },
  { key: 'experienceDetails', label: 'Experience Details *' },
];
export const peopleMissing = (formData) => {
  const rows = (formData.manufacturing?.people || []).filter(r => Object.values(r).some(Boolean));
  if (!rows.length) return ['Staff Details (at least one person)'];
  const needed = peopleCols(formData).filter(c => c.label.endsWith('*')).map(c => c.key);
  return rows.some(r => needed.some(k => !r[k])) ? ['Staff Details (all * columns on every row)'] : [];
};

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
// On PESO's compulsory list for regulators; a foreign maker has neither
const REGULATOR_DOCS = [
  ['sitedocs_pan', 'PAN card'],
  ['sitedocs_gst', 'GST registration certificate'],
];
export const siteDocs = (formData) => [...SITE_DOCS, CONSTITUTION[formData.sitedocs?.firmType], ...(isRegulator(formData) && !isForeign(formData) ? REGULATOR_DOCS : [])].filter(Boolean);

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
