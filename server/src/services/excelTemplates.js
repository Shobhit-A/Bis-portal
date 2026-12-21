// Blank Excel templates for the admin dashboard: each form's own export, run on an empty form.
// A list gets one placeholder row ([Model] etc.) so its rows show too.
const X = require('./excelExport');
// Document checklist rows for the PESO templates, copied from the client's checklist tab (Dec 2026; PESO Ex lists all
// three certificate routes). ponytail: a static copy; re-capture it if the checklist wording in client/src/pages/portal/peso/DocumentChecklist.jsx changes.
const CHECKLISTS = require('./excelTemplateChecklists.json');
// Every dropdown / choice question on each form, read from the forms (Dec 2026): { template: { form label: { options, multi } } }.
// ponytail: a static copy like the checklists above; ALIASES maps an Excel row label to the form's label where they differ.
const DROPDOWNS = require('./excelTemplateDropdowns.json');
const ALIASES = {
  'Please select': 'Are you a new or existing licensee on NSWS?',
  'PESO Category': 'Which PESO approval is this?',
  'Application Type': 'This application is for',
  'Origin': 'Where is the equipment made?',
  'Certificate Set': 'Which certificate route?',
  'Manufactured before?': 'Have you manufactured any pressure vessel, cylinder, container or valve before?',
  'ISO Certified': 'Is the manufacturing unit ISO (or equivalent) certified?',
  'Existing approval issued': 'How was the existing approval issued?',
  'Inspection': 'Who inspects the cylinders?',
  'Goods': 'What will you import?',
  "Manufacturer's Indian distributor?": "Are you the manufacturer's Indian distributor on PESO's record?",
  'Purpose': 'What will the gas be stored for?',
  'Knows Applicable Indian Standard?': 'Do you know the Indian Standard applicable to your product?',
  'Accepts Scheme of Inspection & Testing (SIT)?': 'Do you accept the Scheme of Inspection & Testing (SIT) specified by BIS w.r.t. frequency of testing and inspection?',
  'Correspondence Address Selection': 'Correspondence Address',
  'Govt. Issued Document': 'Govt. Issued Documents',
  'Has Storage Licence?': 'Do you have a PESO storage licence?',
  'Connects directly to cylinder': 'Does the valve connect directly to a gas cylinder?',
};
const norm = (s) => String(s?.richText ? s.richText.map(t => t.text).join('') : s ?? '').replace(/\*/g, '').replace(/\s*\((if|up to)[^)]*\)\s*$/i, '').replace(/\s+/g, ' ').trim().toLowerCase();

// The value cell right of a label that is a dropdown on the form gets the same choices (lists live on a hidden sheet,
// since Excel caps an inline list at 255 characters). Multi-choice questions (checkboxes) allow typing several.
function addDropdowns(wb, key) {
  const lists = DROPDOWNS[key] || {};
  const byLabel = new Map(Object.entries(lists).map(([label, d]) => [norm(label), d]));
  for (const [excel, form] of Object.entries(ALIASES)) if (lists[form]) byLabel.set(norm(excel), lists[form]);
  const sheets = wb.worksheets;
  const store = wb.addWorksheet('Lists', { state: 'veryHidden' });
  const ranges = new Map();
  const matched = new Set();
  for (const ws of sheets) ws.eachRow(row => row.eachCell((cell, col) => {
    if (cell.isMerged && cell.master !== cell) return; // read a merged label once, from its first cell
    const d = byLabel.get(norm(cell.value));
    if (!d) return;
    // The answer cell starts after the label's merged columns; a cell inside the merge is hidden and drops what is picked
    const last = ws._merges?.[cell.address]?.model.right || col;
    const target = ws.getCell(row.number, last + 1);
    if (target.value && !String(target.value).startsWith('[')) return;
    if (!ranges.has(d)) {
      const c = ranges.size + 1;
      d.options.forEach((o, i) => { store.getCell(i + 1, c).value = o; });
      const letter = store.getColumn(c).letter;
      ranges.set(d, `Lists!$${letter}$1:$${letter}$${d.options.length}`);
    }
    target.dataValidation = { type: 'list', allowBlank: true, formulae: [ranges.get(d)], showErrorMessage: !d.multi,
      errorTitle: 'Choose from the list', error: 'Pick one of the choices in the dropdown',
      ...(d.multi ? { showInputMessage: true, promptTitle: 'Several allowed', prompt: 'Pick one, or type several separated by commas' } : {}) };
    matched.add(d);
  }));
  return Object.entries(lists).filter(([, d]) => !matched.has(d)).map(([label]) => label);
}

const ROW = [{ model: '[Model]' }];
const TEMPLATES = {
  FMCS: { title: 'FMCS', gen: X.generateExcel },
  ISI: { title: 'ISI', gen: X.generateExcelISI },
  ISI_RENEWAL: { title: 'ISI Renewal', gen: X.generateExcelISIRenewal },
  CRS: { title: 'CRS', gen: X.generateExcelCRS },
  WPC: { title: 'WPC', gen: X.generateExcelWPC },
  PESO_EX: { title: 'PESO Ex Electrical', gen: X.generateExcelPESO, formType: 'PESO', formData: {
    application: { category: 'ex_electrical' },
    equipment: { items: ROW, components: [{ equipment: '[Model]' }], docDrawings: [{ title: '[Document / drawing name]' }] } } },
  PESO_GAS: { title: 'PESO Gas Valves & Regulators', gen: X.generateExcelPESO, formType: 'PESO', formData: {
    application: { category: 'gas_cylinders' }, design: { items: ROW } } },
  PESO_CYLINDERS: { title: 'PESO Gas Cylinder Manufacture', gen: X.generateExcelPESO, formType: 'PESO', formData: {
    application: { category: 'gas_cylinder_units' }, manufacturing: { people: [{ name: '[Name]' }] }, design: { cylinders: [{ type: '[Cylinder type]' }] } } },
  PESO_IMPORT: { title: 'PESO Gas Cylinder Import', gen: X.generateExcelPESO, formType: 'PESO', formData: {
    application: { category: 'gas_import' }, importgoods: { items: [{ item: '[Item]' }] } } },
  PESO_SMPV: { title: 'PESO SMPV Storage Licence', gen: X.generateExcelPESO, formType: 'PESO', formData: {
    application: { category: 'smpv' }, smpvstore: { gases: [{ gas: '[Gas]' }], vessels: [{ vesselNo: '[Vessel No]' }] } } },
};

async function generateTemplate(key) {
  const t = TEMPLATES[key];
  if (!t) return null;
  const wb = await t.gen({ id: 'template', template: true, label: `${t.title} — blank template`, formType: t.formType || key, status: 'BLANK TEMPLATE',
    createdAt: new Date(), updatedAt: new Date(), user: { username: '—', name: '', email: '' },
    formData: { ...t.formData, checklistRows: CHECKLISTS[key] }, documents: Object.assign([], { template: true }) });
  wb.unmatchedDropdowns = addDropdowns(wb, key);
  return wb;
}

module.exports = { TEMPLATES, generateTemplate };
