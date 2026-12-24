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

// "Which category?" guide, first sheet of the PESO templates. Copied from the form (Dec 2026):
// PESO's "Not sure which one? See examples" box. ponytail: a static copy, like the lists above.
const GUIDES = require('./excelTemplateGuides.json');
const PESO_CATEGORY = { PESO_EX: 'ex_electrical', PESO_GAS: 'gas_cylinders', PESO_CYLINDERS: 'gas_cylinder_units', PESO_IMPORT: 'gas_import', PESO_SMPV: 'smpv' };
const BORDER = { style: 'thin', color: { argb: 'FFD0D7E2' } };
function addGuide(wb, key) {
  const peso = PESO_CATEGORY[key];
  if (!peso) return;
  const ws = wb.addWorksheet('Which Category', { views: [{ showGridLines: false }] });
  ws.orderNo = -2; // first sheet: read before filling in
  const cols = [34, 52, 46, 26];
  ws.columns = cols.map(width => ({ width }));
  const n = cols.length;
  const put = (r, c, value, style = {}) => {
    const cell = ws.getCell(r, c);
    cell.value = value;
    cell.font = { name: 'Calibri', size: style.size || 10, bold: !!style.bold, color: { argb: style.fg || 'FF000000' } };
    cell.alignment = { vertical: 'middle', horizontal: style.align || 'left', wrapText: true };
    if (style.bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.bg } };
    cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
  };
  const band = (r, text, style, height) => { ws.mergeCells(r, 1, r, n); put(r, 1, text, style); ws.getRow(r).height = height; };
  // rough row height for wrapped text: lines of the longest cell x 14pt
  const fit = (r, texts) => { ws.getRow(r).height = Math.max(20, 14 * Math.max(...texts.map((t, i) => Math.ceil(String(t).length / (cols[i] - 3)))) + 6); };
  let r = 1;
  const mine = GUIDES.peso.find(g => g.key === peso);
  band(r++, 'WHICH PESO CATEGORY IS YOUR PRODUCT?', { bold: true, size: 14, fg: 'FFFFFFFF', bg: 'FF1F5C99', align: 'center' }, 32);
  band(r++, `This template is for: ${mine.name}. Check your product is in the "Products" column of that row. If it fits another row, ask us for that template instead.`,
    { fg: 'FF8B0000', bg: 'FFFFF3CD' }, 34);
  r++;
  ['Category (PESO rules)', 'Products it covers', 'What the approval is for', 'Blank template to use'].forEach((h, i) => put(r, i + 1, h, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', align: 'center' }));
  ws.getRow(r++).height = 22;
  GUIDES.peso.forEach(g => {
    const tpl = Object.keys(PESO_CATEGORY).find(k => PESO_CATEGORY[k] === g.key);
    const here = g.key === peso;
    const row = [g.name, g.products, g.usedFor, TEMPLATES[tpl].title + (here ? '  ✔ this template' : '')];
    row.forEach((v, i) => put(r, i + 1, v, { bold: i === 0 || (here && i === 3), fg: i === 0 ? 'FF1A3C5E' : 'FF000000', bg: here ? 'FFE2F0D9' : 'FFFFFFFF' }));
    fit(r++, row);
  });
  r++;
  band(r++, 'How to decide: 1) Ex equipment works in hazardous areas with flammable gas (motors, lights, cameras, panels). 2) A valve or regulator that fits on a gas cylinder → Valves and regulators. '
    + '3) Making the cylinders themselves → Manufacture of cylinders. 4) Bringing cylinders, valves or LPG regulators made abroad into India → Licence to import. '
    + '5) Storing gas at your site in a fixed tank → SMPV storage licence.', { bg: 'FFEEF2F7' }, 62);
}

async function generateTemplate(key) {
  const t = TEMPLATES[key];
  if (!t) return null;
  const wb = await t.gen({ id: 'template', template: true, label: `${t.title} — blank template`, formType: t.formType || key, status: 'BLANK TEMPLATE',
    createdAt: new Date(), updatedAt: new Date(), user: { username: '—', name: '', email: '' },
    formData: { ...t.formData, checklistRows: CHECKLISTS[key] }, documents: Object.assign([], { template: true }) });
  wb.unmatchedDropdowns = addDropdowns(wb, key);
  addGuide(wb, key);
  return wb;
}

module.exports = { TEMPLATES, generateTemplate };
