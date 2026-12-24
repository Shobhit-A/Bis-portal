const ExcelJS = require('exceljs');

function tb() {
  const s = { style: 'thin', color: { argb: 'FFCCCCCC' } };
  return { top: s, left: s, bottom: s, right: s };
}

// Fill all cells in a range with a color BEFORE merging (prevents ghost cells)
function fillRange(ws, r1, c1, r2, c2, argb) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const cell = ws.getCell(r, c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
      cell.border = tb();
    }
  }
}

function setCell(ws, row, col, value, { bold = false, fg = 'FF000000', bg = 'FFFFFFFF', align = 'left', size = 10, wrap = false, italic = false } = {}) {
  const cell = ws.getCell(row, col);
  cell.value = value ?? '';
  cell.font = { name: 'Calibri', bold, color: { argb: fg }, size, italic };
  cell.alignment = { horizontal: align, vertical: 'middle', wrapText: wrap };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
  cell.border = tb();
  return cell;
}

function mergeSet(ws, r1, c1, r2, c2, value, opts = {}) {
  const { bold = false, fg = 'FF000000', bg = 'FFFFFFFF', align = 'left', size = 10, wrap = true, italic = false } = opts;
  fillRange(ws, r1, c1, r2, c2, bg);
  try { ws.unMergeCells(r1, c1, r2, c2); } catch (e) {}
  ws.mergeCells(r1, c1, r2, c2);
  const cell = ws.getCell(r1, c1);
  cell.value = value ?? '';
  cell.font = { name: 'Calibri', bold, color: { argb: fg }, size, italic };
  cell.alignment = { horizontal: align, vertical: 'middle', wrapText: wrap };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
  cell.border = tb();
  return cell;
}

function spacer(ws, row, ncol, h = 5) {
  ws.getRow(row).height = h;
  mergeSet(ws, row, 1, row, ncol, '', { bg: 'FFEEF2F7' });
}

function titleRow(ws, row, ncol, text) {
  ws.getRow(row).height = 32;
  mergeSet(ws, row, 1, row, ncol, text, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 14, align: 'center' });
}

function noteRow(ws, row, ncol, text, h = 18) {
  ws.getRow(row).height = h;
  mergeSet(ws, row, 1, row, ncol, '  ' + text, { bold: false, fg: 'FF8B0000', bg: 'FFFFF3CD', size: 9 });
}

function secHeader(ws, row, ncol, text) {
  ws.getRow(row).height = 20;
  mergeSet(ws, row, 1, row, ncol, '   ' + text, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 11 });
}

function secHeader2(ws, row, ncol, text) {
  // 2E75B6 sub-section header
  ws.getRow(row).height = 20;
  mergeSet(ws, row, 1, row, ncol, '   ' + text, { bold: true, fg: 'FFFFFFFF', bg: 'FF2E75B6', size: 11 });
}

function subLabel(ws, row, ncol, text) {
  // D6E4F0 sub-label row (used in Management sheet)
  ws.getRow(row).height = 18;
  mergeSet(ws, row, 1, row, ncol, '  ' + text, { bold: true, fg: 'FF1A3C5E', bg: 'FFD6E4F0', size: 10 });
}

function infoRow(ws, row, ncol, text, h = 18) {
  ws.getRow(row).height = h;
  mergeSet(ws, row, 1, row, ncol, '  ' + text, { bold: false, fg: 'FF555555', bg: 'FFEEF2F7', size: 9 });
}

// label (right-aligned, DCE9F5) + value (white) — 4-col sheet
// A wrapped label needs a taller row: Excel does not resize these rows when the file opens
const fitLabel = (ws, col, text, h) => Math.max(h, 15 * Math.ceil(String(text ?? '').length / Math.max(8, (ws.getColumn(col).width || 30) - 4)) + 4);

function lv2(ws, row, lbl1, val1, lbl2, val2, h = 20) {
  ws.getRow(row).height = Math.max(fitLabel(ws, 1, lbl1, h), lbl2 ? fitLabel(ws, 3, lbl2, h) : h);
  setCell(ws, row, 1, lbl1, { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
  setCell(ws, row, 2, val1, { bold: false, fg: 'FF000000', bg: 'FFFFFFFF', align: 'left', size: 10 });
  if (lbl2) {
    setCell(ws, row, 3, lbl2, { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, row, 4, val2 ?? '', { bold: false, fg: 'FF000000', bg: 'FFFFFFFF', align: 'left', size: 10 });
  } else {
    fillRange(ws, row, 3, row, 4, 'FFEEF2F7');
    mergeSet(ws, row, 3, row, 4, '', { bg: 'FFEEF2F7' });
  }
}

// label full width, value B-D merged — 4-col sheet
function lv1(ws, row, label, value, ncol = 4, h = 20) {
  ws.getRow(row).height = fitLabel(ws, 1, label, h);
  setCell(ws, row, 1, label, { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
  mergeSet(ws, row, 2, row, ncol, value ?? '', { bold: false, fg: 'FF000000', bg: 'FFFFFFFF', align: 'left', size: 10 });
}

// Draw a styled table — headers row + data rows
function drawTable(ws, startRow, headers, dataRows, colCount) {
  ws.getRow(startRow).height = 28;
  headers.forEach((h, i) => {
    if (h.merge) {
      fillRange(ws, startRow, h.col, startRow, h.col + h.merge - 1, 'FF1F5C99');
      mergeSet(ws, startRow, h.col, startRow, h.col + h.merge - 1, h.label,
        { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
    } else {
      setCell(ws, startRow, h.col, h.label,
        { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
    }
  });

  for (let c = 1; c <= colCount; c++) {
    const cell = ws.getCell(startRow, c);
    if (!cell.value && (!cell.fill || cell.fill.fgColor?.argb !== 'FF1F5C99')) {
      setCell(ws, startRow, c, '', { bg: 'FF1F5C99' });
    }
  }

  // Data rows — minimum 3 if no data
  const rows = (dataRows && dataRows.length > 0) ? dataRows : [{}, {}, {}];
  rows.forEach((rowData, ri) => {
    const r = startRow + 1 + ri;
    const bg = ri % 2 === 0 ? 'FFFFFFFF' : 'FFF4F6F7';
    ws.getRow(r).height = 20;
    for (let c = 1; c <= colCount; c++) {
      setCell(ws, r, c, '', { bg });
    }
    headers.forEach(h => {
      const val = h.key ? (rowData[h.key] ?? '') : '';
      if (h.merge) {
        mergeSet(ws, r, h.col, r, h.col + h.merge - 1, val, { bg, size: 9 });
      } else {
        setCell(ws, r, h.col, val, { bg, size: 9 });
      }
    });
  });

  return startRow + 1 + rows.length;
}

// Documents we send the client a format for (covering letter, application form, OEM authorisation)
const FORMAT_PROVIDED = ['application_covering_letter', 'application_signed_form', 'agent_authorisation_letter'];
function getDoc(documents, fieldKey) {
  // Blank templates (services/excelTemplates.js) mark every upload row
  if (documents?.template) return FORMAT_PROVIDED.includes(fieldKey) ? '⬆ Upload document (format will be provided to you)' : '⬆ Upload document';
  // A slot can hold several files: fieldKey, then fieldKey__2, fieldKey__3 … (client MultiFileUpload)
  return (documents || []).filter(d => d.fieldKey === fieldKey || d.fieldKey.startsWith(`${fieldKey}__`)).map(d => d.fileName).join(', ');
}

// ============================================================
// Shared sheets — identical across FMCS and ISI, which use the same
// tab components (Management, Manufacturing, Packaging, Testing,
// Test Report, Declaration, Document Checklist) for these sections.
// ============================================================

function addManagementSheet(wb, mgmt, docs, clientInfo) {
  const ws = wb.addWorksheet('Management Details');
  ws.columns = [{ width: 20 }, { width: 20 }, { width: 16 }, { width: 22 }, { width: 18 }, { width: 22 }, { width: 38 }];
  const NC = 7;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'MANAGEMENT DETAILS');
  noteRow(ws, r++, NC, "* Mandatory Fields   |   Firm's Management Details for BIS Certification Application");
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, "1.  Firm's Management Details");
  spacer(ws, r++, NC, 5);
  subLabel(ws, r++, NC, 'Top Management Details  (Add all Directors / Partners / Proprietors)');
  spacer(ws, r++, NC, 4);

  // Top Management table — cols 1-6 (col 7 note)
  const topMgmt = mgmt.topManagement || [];
  r = drawTable(ws, r, [
    { col: 1, label: 'Name *', key: 'name' },
    { col: 2, label: 'Designation *', key: 'designation' },
    { col: 3, label: 'Contact No. *', key: 'contact' },
    { col: 4, label: 'Email ID *', key: 'email' },
    { col: 5, label: 'DIN (If Applicable)', key: 'din' },
    { col: 6, label: 'Note: Add rows for each Director/Partner', key: '' },
  ], topMgmt, 7);

  spacer(ws, r++, NC, 6);
  subLabel(ws, r++, NC, 'AIR Details (Single) — Authorized Indian Representative');
  spacer(ws, r++, NC, 4);

  // AIR table — single row
  const airLetter = getDoc(docs, 'management_air_letter');
  const airRowData = (mgmt.airRow && mgmt.airRow[0]) || {};
  const airData = [{
    name: airRowData.name || '',
    designation: airRowData.designation || '',
    contact: airRowData.contact || '',
    email: airRowData.email || '',
    din: airRowData.din || '',
    letter: airLetter || '',
    residency: airRowData.residency || ''
  }];
  ws.getRow(r).height = 28;
  ['Name *', 'Designation *', 'Contact No. *', 'Email ID *', 'DIN (If Applicable)', 'AIR Nomination Letter *', 'Residency Status *'].forEach((h, i) => {
    setCell(ws, r, i + 1, h, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
  });
  r++;
  ws.getRow(r).height = 22;
  ['name', 'designation', 'contact', 'email', 'din', 'letter', 'residency'].forEach((k, i) => {
    setCell(ws, r, i + 1, airData[0][k] || '', { bg: 'FFFFFFFF', size: 9 });
  });
  r++;
  // PDF note for AIR letter
  ws.getRow(r).height = 16;
  for (let c = 1; c <= NC; c++) setCell(ws, r, c, '', { bg: 'FFEEF2F7' });
  setCell(ws, r, 6, 'Duly Signed and Sealed PDF copy Required', { fg: 'FFFF0000', bg: 'FFFFFDE7', size: 8 });
  r++;

  spacer(ws, r++, NC, 6);
  subLabel(ws, r++, NC, 'Correspondence Details');
  spacer(ws, r++, NC, 4);

  // Correspondence
  ws.getRow(r).height = 22;
  mergeSet(ws, r, 1, r, 3, 'Correspondence Address Communication *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
  mergeSet(ws, r, 4, r, NC, mgmt.corrAddress || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  ws.getRow(r).height = 20;
  mergeSet(ws, r, 1, r, 2, 'Name of Contact Person *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
  mergeSet(ws, r, 3, r, 3, mgmt.corrName || '', { bg: 'FFFFFFFF', size: 10 });
  mergeSet(ws, r, 4, r, 5, 'Designation of Contact Person *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
  mergeSet(ws, r, 6, r, NC, mgmt.corrDesignation || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  ws.getRow(r).height = 20;
  mergeSet(ws, r, 1, r, 2, 'E-Mail ID *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
  mergeSet(ws, r, 3, r, 3, mgmt.corrEmail || '', { bg: 'FFFFFFFF', size: 10 });
  mergeSet(ws, r, 4, r, 5, 'Contact Number *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
  mergeSet(ws, r, 6, r, NC, mgmt.corrContact || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  infoRow(ws, r++, NC, 'Note: Email ID of the firm / authorized signatory of the firm only to be filled.');
  spacer(ws, r++, NC, 6);
  subLabel(ws, r++, NC, 'Technical Management / Quality Assurance / Control Personnel Details');
  spacer(ws, r++, NC, 4);

  // Tech table
  const techRows = (mgmt.techPersonnel || []).map((p, i) => ({
    name: p.name || '',
    designation: p.designation || '',
    qualification: p.qualification || '',
    qualDoc: getDoc(docs, `management_qual_doc_${i}`),
    experience: p.experience || '',
    photo: getDoc(docs, `management_photo_${i}`)
  }));
  ws.getRow(r).height = 28;
  ['Name *', 'Designation *', 'Qualification *', 'Qualification Document *\n(write filename)', 'Experience (in years) *', 'Photo *\n(write filename)', ''].forEach((h, i) => {
    setCell(ws, r, i + 1, h, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
  });
  r++;
  const techData = techRows.length > 0 ? techRows : [{}, {}, {}].map(() => ({ name: '', designation: '', qualification: '', qualDoc: 'PDF copy Required', experience: '', photo: 'JPEG copy Required' }));
  techData.forEach((row, ri) => {
    const bg = ri % 2 === 0 ? 'FFFFFFFF' : 'FFF4F6F7';
    ws.getRow(r).height = 22;
    ['name', 'designation', 'qualification', 'qualDoc', 'experience', 'photo'].forEach((k, i) => {
      const isNote = (k === 'qualDoc' || k === 'photo') && !row[k];
      setCell(ws, r, i + 1, row[k] || (k === 'qualDoc' ? 'PDF copy Required' : k === 'photo' ? 'JPEG copy Required' : ''), {
        bg: isNote ? 'FFFFFDE7' : bg,
        fg: isNote ? 'FFFF0000' : 'FF000000',
        size: 9
      });
    });
    setCell(ws, r, 7, '', { bg });
    r++;
  });

  infoRow(ws, r++, NC, 'Note: Add rows for each technical/QA personnel. Attach qualification documents and passport-size photo.');
  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addManufacturingSheet(wb, mfg, docs, clientInfo) {
  const ws = wb.addWorksheet('Manufacturing Process');
  ws.columns = [{ width: 28 }, { width: 22 }, { width: 18 }, { width: 30 }, { width: 30 }, { width: 20 }];
  const NC = 6;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'MANUFACTURING PROCESS');
  noteRow(ws, r++, NC, '* Mandatory Fields');
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '1.  Raw Material Details');
  spacer(ws, r++, NC, 5);

  r = drawTable(ws, r, [
    { col: 1, label: 'Raw Material\n(with grade, if any) *', key: 'material' },
    { col: 2, label: 'Name of Supplier *', key: 'supplier' },
    { col: 3, label: 'Supplier Country *', key: 'supplierCountry' },
    { col: 4, label: 'Conformity of Material', key: 'conformity' },
    { col: 5, label: 'How Received\n(Batches/Lots/Nature of Package) *', key: 'howReceived' },
    { col: 6, label: 'Records Maintained', key: 'records' },
  ], mfg.rawMaterials || [], NC);

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '2.  Outsourcing & Hygiene');
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 30;
  mergeSet(ws, r, 1, r, 3, 'Do you outsource any part of manufacturing process? *\n(If Yes, submit: agreement with manufacturing unit + controls on outsourced process/product)',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, mfg.outsourcing || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  if (docs?.template || mfg.outsourcing === 'Yes') {
    const outsourceDoc = getDoc(docs, 'manufacturing_outsource_doc');
    ws.getRow(r).height = 20;
    mergeSet(ws, r, 1, r, 3, 'Outsourcing Agreement Document', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
    mergeSet(ws, r, 4, r, NC, outsourceDoc || '', { fg: outsourceDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
  }
  ws.getRow(r).height = 28;
  mergeSet(ws, r, 1, r, 3, 'Maintenance of Hygienic Conditions? *\n(If Yes, submit supporting docs)',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, mfg.hygiene || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  if (docs?.template || mfg.hygiene === 'Yes') {
    const hygieneDoc = getDoc(docs, 'manufacturing_hygiene_doc');
    ws.getRow(r).height = 20;
    mergeSet(ws, r, 1, r, 3, 'Hygiene Supporting Document', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
    mergeSet(ws, r, 4, r, NC, hygieneDoc || '', { fg: hygieneDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
  }
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '3.  Process Flow Chart & Factory Layout');
  spacer(ws, r++, NC, 5);

  const flowDoc = getDoc(docs, 'manufacturing_flowchart');
  ws.getRow(r).height = 36;
  mergeSet(ws, r, 1, r, 3, 'Process Flow Chart covering all processes of manufacture\n(from Raw Material to Finished Product, including In-Process Controls & Outsourced stages) *',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, flowDoc || 'Write filename of uploaded document. PDF copy required.',
    { fg: flowDoc ? 'FF000000' : 'FFFF0000', bg: flowDoc ? 'FFFFFFFF' : 'FFFFFDE7', size: 9, wrap: true });
  r++;

  const layoutDoc = getDoc(docs, 'manufacturing_layout');
  ws.getRow(r).height = 28;
  mergeSet(ws, r, 1, r, 3, 'Enclose Layout Plan of Factory *\n(Upload document)',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, layoutDoc || '', { bg: 'FFFFFFFF', size: 10 });
  r++;

  const machineryDoc = getDoc(docs, 'manufacturing_machinery');
  ws.getRow(r).height = 28;
  mergeSet(ws, r, 1, r, 3, 'Manufacturing Machinery List *\n(Upload document)',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, machineryDoc || '', { bg: 'FFFFFFFF', size: 10 });
  r++;

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '4.  Production Details');
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 28;
  ['Unit of Production\n(as per IS Standard)', 'Production Value\n(Actual approx. value per annum in ₹)', 'Present Installed Capacity'].forEach((h, i) => {
    setCell(ws, r, i + 1, h, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
  });
  for (let c = 4; c <= NC; c++) setCell(ws, r, c, '', { bg: 'FF1F5C99' });
  r++;
  ws.getRow(r).height = 22;
  setCell(ws, r, 1, mfg.productionUnit || '', { bg: 'FFFFFFFF', size: 9 });
  setCell(ws, r, 2, mfg.productionValue || '', { bg: 'FFFFFFFF', size: 9 });
  setCell(ws, r, 3, mfg.installedCapacity || '', { bg: 'FFFFFFFF', size: 9 });
  for (let c = 4; c <= NC; c++) setCell(ws, r, c, '', { bg: 'FFF4F6F7' });
  r++;
  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addPackagingSheet(wb, pkg, docs, clientInfo) {
  const ws = wb.addWorksheet('Packaging & Brand Details');
  ws.columns = [{ width: 28 }, { width: 20 }, { width: 24 }, { width: 18 }, { width: 22 }, { width: 22 }];
  const NC = 6;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'PACKAGING & BRAND DETAILS');
  noteRow(ws, r++, NC, '* Mandatory Fields');
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '1.  Packaging and Marking Details');
  spacer(ws, r++, NC, 5);

  const pkgRows = (pkg.packagingRows || []).map((row, i) => ({
    nature: row.nature || '',
    marking: row.marking || '',
    method: row.method || '',
    qty: row.qty || '',
    labelFile: getDoc(docs, `packaging_label_${i}`),
    batchCode: row.batchCode || '',
  }));

  r = drawTable(ws, r, [
    { col: 1, label: 'Nature of Packaging *', key: 'nature' },
    { col: 2, label: 'Marking on Article *', key: 'marking' },
    { col: 3, label: 'Method of Marking *\n(brand, product description, type, rating etc.)', key: 'method' },
    { col: 4, label: 'Quantity per Package *', key: 'qty' },
    { col: 5, label: 'Form of Label(s) *\n(write filename)', key: 'labelFile' },
    { col: 6, label: 'Batch / Code / Serial No.\nfor Identification *', key: 'batchCode' },
  ], pkgRows, NC);

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '2.  Brand / Trademark Details');
  spacer(ws, r++, NC, 5);

  const brandRows = (pkg.brands || []).map((b, i) => ({
    brandName: b.brandName || '',
    ownedBy: b.ownedBy || '',
    status: b.status || '',
    regDate: b.regDate || '',
    file: getDoc(docs, `packaging_brand_file_${i}`) || ''
  }));

  r = drawTable(ws, r, [
    { col: 1, label: 'Brand Name / Trademark *\n(actual design depiction)', key: 'brandName' },
    { col: 2, label: 'Owned By *', key: 'ownedBy' },
    { col: 3, label: 'Registered / Unregistered *', key: 'status' },
    { col: 4, label: 'Date of Registration /\nIntroduction *', key: 'regDate' },
    { col: 5, label: 'Upload File\n(write filename) *', key: 'file', merge: 2 },
  ], brandRows, NC);

  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addTestingSheet(wb, testing, docs, clientInfo) {
  const ws = wb.addWorksheet('Testing & Inspection Details');
  ws.columns = [{ width: 14 }, { width: 24 }, { width: 28 }, { width: 20 }, { width: 24 }];
  const NC = 5;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'TESTING & INSPECTION DETAILS');
  noteRow(ws, r++, NC, '* Mandatory Fields');
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '1.  In-House Testing Facility');
  spacer(ws, r++, NC, 5);
  ws.getRow(r).height = 24;
  mergeSet(ws, r, 1, r, 3, 'Do you have in house facility for complete testing of product as per Indian Standard *',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 4, r, NC, testing.inHouseTesting || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  if (docs?.template || testing.inHouseTesting === 'No') {
    const consentDoc = getDoc(docs, 'testing_consent_letter');
    ws.getRow(r).height = 20;
    mergeSet(ws, r, 1, r, 3, 'Upload Consent Letter', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
    mergeSet(ws, r, 4, r, NC, consentDoc || '', { fg: consentDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
  }
  spacer(ws, r++, NC, 5);
  subLabel(ws, r++, NC, 'Please list the tests you intend to sub-contract');
  spacer(ws, r++, NC, 4);

  const subTestRows = (testing.subContractedTests || []).map(row => ({
    clauseNo: row.clauseNo || '',
    testName: row.testName || '',
    labRelationship: row.labRelationship || '',
    labName: row.labName || '',
    bisRecognized: row.bisRecognized || '',
  }));

  r = drawTable(ws, r, [
    { col: 1, label: 'Clause No.\nof IS', key: 'clauseNo' },
    { col: 2, label: 'Test to be\nSub-Contracted', key: 'testName' },
    { col: 3, label: 'Name of the lab/ group co. / CM/L-no.\nof the licence with whom sharing is intended', key: 'labRelationship' },
    { col: 4, label: 'Name Of LAB', key: 'labName' },
    { col: 5, label: 'BIS Recognised or\nEmpanelled Lab?', key: 'bisRecognized' },
  ], subTestRows, NC);

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '2.  List of Testing Equipment');
  spacer(ws, r++, NC, 5);
  const equipDoc = getDoc(docs, 'testing_equipment_list');
  ws.getRow(r).height = 28;
  mergeSet(ws, r, 1, r, 4, 'List of Testing Equipment (includes measuring instruments, chemicals, glassware etc.) *  — Upload document',
    { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 5, r, NC, equipDoc || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  ws.getRow(r).height = 16;
  for (let c = 1; c <= NC; c++) setCell(ws, r, c, '', { bg: 'FFFFFFFF' });
  setCell(ws, r, 1, equipDoc ? '' : 'PDF Copy Required', { fg: 'FFFF0000', bg: 'FFFFFFFF', size: 8 });
  r++;
  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addTestReportSheet(wb, tr, docs, clientInfo) {
  const ws = wb.addWorksheet('Test Report Details');
  ws.columns = [{ width: 55 }, { width: 40 }, { width: 20 }, { width: 20 }];
  let r = 1;
  spacer(ws, r++, 4, 8);
  titleRow(ws, r++, 4, 'TEST REPORT - DETAILS');
  noteRow(ws, r++, 4, '* Mandatory Fields');
  spacer(ws, r++, 4, 6);
  secHeader(ws, r++, 4, 'Test Report');
  spacer(ws, r++, 4, 4);

  // Fall back to the pre-rebuild field/fieldKey names for submissions filled out before
  // this tab was rebuilt to match the real BIS portal — old data must not just vanish.
  const inHouseDoc = getDoc(docs, 'testReport_inhouse') || getDoc(docs, 'testReport_product_files');
  const rawMatConformity = tr.rawMaterialConformity || tr.rawMatConformityRequired || '';

  lv1(ws, r++, 'A) In House Test Report For The Product (In the Format as per Form IV in Scheme I of Regulations) *', inHouseDoc, 4, 34);
  lv1(ws, r++, 'B) For Raw Material (Used in Finished Product Sample Lot) — If Indian Standard requires raw material conformity *', rawMatConformity, 4, 34);
  if (rawMatConformity === 'Yes') {
    lv1(ws, r++, 'Raw Material Conformity Test Report *', getDoc(docs, 'testReport_raw_material_conformity'));
  }

  spacer(ws, r++, 4, 5);
  mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addDeclarationSheet(wb, decl, docs, clientInfo) {
  const ws = wb.addWorksheet('Declaration & Undertaking');
  ws.columns = [{ width: 55 }, { width: 40 }, { width: 20 }, { width: 20 }];
  const NC = 4;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'DECLARATION & UNDERTAKING');
  noteRow(ws, r++, NC, '* Mandatory Fields');
  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '1.  Miscellaneous Declaration');
  spacer(ws, r++, NC, 5);

  const statutoryDoc = getDoc(docs, 'declaration_statutory_docs');
  ws.getRow(r).height = 30;
  setCell(ws, r, 1, 'Any Statutory Permissions required for the product category? *\n(If Yes, upload docs)', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  setCell(ws, r, 2, decl.statutoryPermissions || '', { bg: 'FFFFFFFF', size: 10 });
  setCell(ws, r, 3, statutoryDoc || (decl.statutoryPermissions === 'Yes' ? 'PDF copy required' : ''), { fg: statutoryDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 9 });
  setCell(ws, r, 4, '', { bg: 'FFFFFFFF' });
  r++;

  const otherInfoDoc = getDoc(docs, 'declaration_other_info');
  ws.getRow(r).height = 30;
  setCell(ws, r, 1, 'Does the firm intend to provide any other information? *\n(If Yes, upload docs and enter filename)', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  setCell(ws, r, 2, decl.otherInfo || '', { bg: 'FFFFFFFF', size: 10 });
  setCell(ws, r, 3, otherInfoDoc || (decl.otherInfo === 'Yes' ? 'PDF copy required' : ''), { fg: otherInfoDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 9 });
  setCell(ws, r, 4, '', { bg: 'FFFFFFFF' });
  r++;

  const otherReqDoc = getDoc(docs, 'declaration_other_request');
  ws.getRow(r).height = 30;
  setCell(ws, r, 1, 'Does the firm intend to submit any other request for consideration? *\n(If Yes, upload docs and enter filename)', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  setCell(ws, r, 2, decl.otherRequest || '', { bg: 'FFFFFFFF', size: 10 });
  setCell(ws, r, 3, otherReqDoc || (decl.otherRequest === 'Yes' ? 'PDF copy required' : ''), { fg: otherReqDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 9 });
  setCell(ws, r, 4, '', { bg: 'FFFFFFFF' });
  r++;

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '2.  Application Submission Details');
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 22;
  setCell(ws, r, 1, 'Name of the Person Submitting Application *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  mergeSet(ws, r, 2, r, NC, decl.submitterName || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  ws.getRow(r).height = 22;
  setCell(ws, r, 1, 'Designation of the Person Submitting Application *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  mergeSet(ws, r, 2, r, NC, decl.submitterDesignation || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  const authDoc = getDoc(docs, 'declaration_auth_letter');
  ws.getRow(r).height = 28;
  setCell(ws, r, 1, 'Authorization Letter of Person Submitting Application *\n(If applicable, write filename)', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10, wrap: true });
  mergeSet(ws, r, 2, r, NC, authDoc || '', { bg: 'FFFFFFFF', size: 10 });
  r++;

  spacer(ws, r++, NC, 6);
  secHeader2(ws, r++, NC, '3.  Working Days & Weekly Off');
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 22;
  setCell(ws, r, 1, 'Weekly Off? * (If Yes, mention days)', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  setCell(ws, r, 2, decl.weeklyOff || '', { bg: 'FFFFFFFF', size: 10 });
  setCell(ws, r, 3, 'Days (if Yes) *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  setCell(ws, r, 4, decl.weeklyOffDays || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 24;
  mergeSet(ws, r, 1, r, NC, '  I/We hereby declare that the information furnished above is true and correct to the best of my/our knowledge and belief.',
    { bold: false, fg: 'FF1A3C5E', bg: 'FFD6E4F0', size: 10 });
  r++;
  spacer(ws, r++, NC, 5);

  ws.getRow(r).height = 22;
  setCell(ws, r, 1, 'Signature of Authorised Signatory:', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  mergeSet(ws, r, 2, r, NC, decl.signatoryName || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  ws.getRow(r).height = 22;
  setCell(ws, r, 1, 'Date:', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', size: 10 });
  mergeSet(ws, r, 2, r, NC, decl.signDate || '', { bg: 'FFFFFFFF', size: 10 });
  r++;
  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

function addChecklistSheet(wb, checklist, docs, clientInfo) {
  const ws = wb.addWorksheet('Document Checklist');
  ws.columns = [{ width: 6 }, { width: 52 }, { width: 16 }, { width: 14 }, { width: 28 }];
  const NC = 5;
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'DOCUMENT CHECKLIST');
  noteRow(ws, r++, NC, 'Please collect and submit all documents listed below. Mark status once provided.');
  spacer(ws, r++, NC, 6);

  ws.getRow(r).height = 28;
  ['S.No.', 'Document', 'Requirement', 'Template\nProvided?', 'Status\n(Provided / Pending)'].forEach((h, i) => {
    setCell(ws, r, i + 1, h, { bold: true, fg: 'FFFFFFFF', bg: 'FF1F5C99', size: 9, align: 'center', wrap: true });
  });
  r++;

  const DOCS = [
    ['Address Proof (Registered Office)', 'Mandatory'],
    ['GST Certificate', 'Mandatory'],
    ['Proof of Establishment of Firm (Business Licence / Incorporation)', 'Mandatory'],
    ['Business Licence (Company Incorporation Certificate)', 'Mandatory'],
    ['Address Proof (Factory / Manufacturing Unit)', 'Mandatory'],
    ['Supporting Docs of Product Variety', 'Optional'],
    ['Qualification Document & Photograph of Technical Manager', 'Mandatory'],
    ['Process Flowchart covering all Manufacturing Processes', 'Mandatory'],
    ['Layout Plan of Factory', 'Mandatory'],
    ['Manufacturing Machinery List', 'Mandatory'],
    ['Trademark Registration Details (Certification & Declaration)', 'Mandatory'],
    ['List of Testing Equipment', 'Mandatory'],
    ['In-House Test Report for the Product', 'Mandatory'],
    ['Agreement with Manufacturing Unit for Outsourcing', 'Mandatory'],
    ['Controls on Outsourced Process & Product on Receipt (IQC docs)', 'Mandatory'],
    ['Test Report / Test Certificate (from BIS / BIS Recognised / Empanelled Lab)', 'Mandatory'],
    ['Statutory Permissions required for the Product Category', 'Optional'],
    ['Authorization Letter of Person Submitting the Application', 'Mandatory'],
    ['Form of Label(s) (Nature of Packaging)', 'Mandatory'],
    ['Payment Receipt', 'Mandatory'],
    ['Scope of License', 'Mandatory'],
    ['List of Models to be covered in BIS Certification', 'Mandatory'],
    ['Quality Assurance System (Quality Manual)', 'Mandatory'],
    ['Drawing of Product', 'Mandatory'],
    ['Calibration Certificates (for testing equipment)', 'Mandatory'],
    ['Location Plan of Factory (Google Coordinates / Map)', 'Mandatory'],
    ['Undertaking (Acceptance of Marking Fee & STI)', 'Mandatory'],
    ['Declaration', 'Mandatory'],
    ['Undertaking for Arrangement of Water / Electricity', 'Mandatory'],
    ['Weekly Off Declaration (Working Days)', 'Mandatory'],
  ];

  DOCS.forEach(([docName, req], idx) => {
    const sno = idx + 1;
    const rowBg = sno % 2 === 0 ? 'FFF4F6F7' : 'FFFFFFFF';
    const status = checklist[String(sno)] || '';
    let statusBg = 'FFFFFFFF', statusFg = 'FF000000';
    if (status === 'Provided') { statusBg = 'FFC3E6CB'; statusFg = 'FF155724'; }
    else if (status === 'Pending') { statusBg = 'FFFFF3CD'; statusFg = 'FF856404'; }
    else if (status === 'Not Applicable') { statusBg = 'FFE2E3E5'; statusFg = 'FF383D41'; }

    ws.getRow(r).height = 22;
    setCell(ws, r, 1, sno, { bold: true, fg: 'FF1A3C5E', bg: rowBg, align: 'center', size: 9 });
    setCell(ws, r, 2, docName, { bg: rowBg, size: 9, wrap: true });
    setCell(ws, r, 3, req, {
      bold: true,
      fg: req === 'Mandatory' ? 'FF8B0000' : 'FF666600',
      bg: req === 'Mandatory' ? 'FFFFE8E8' : 'FFFFFDE7',
      align: 'center', size: 9
    });
    setCell(ws, r, 4, '', { bg: 'FFFFFFFF', size: 9 });
    setCell(ws, r, 5, status, { fg: statusFg, bg: statusBg, align: 'center', size: 9, bold: !!status });
    r++;
  });

  const miscDoc = getDoc(docs, 'checklist_misc');
  ws.getRow(r).height = 22;
  setCell(ws, r, 1, '', { bg: 'FFFFFFFF' });
  setCell(ws, r, 2, 'Miscellaneous Document', { bg: 'FFFFFFFF', size: 9, wrap: true });
  setCell(ws, r, 3, 'Optional', { bold: true, fg: 'FF666600', bg: 'FFFFFDE7', align: 'center', size: 9 });
  setCell(ws, r, 4, '', { bg: 'FFFFFFFF' });
  setCell(ws, r, 5, miscDoc || '', { bg: 'FFFFFFFF', size: 9 });
  r++;

  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
}

async function generateExcel(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();

  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const reg = fd.registration || {};
  const org = fd.organization || {};
  const mgmt = fd.management || {};
  const mfg = fd.manufacturing || {};
  const pkg = fd.packaging || {};
  const testing = fd.testing || {};
  const tr = fd.testReport || {};
  const decl = fd.declaration || {};
  const checklist = fd.checklist || {};

  const clientInfo = `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`;

  // ============================================================
  // SHEET 1 — REGISTRATION FORM
  // Col widths: A=28, B=42, C=28, D=42
  // ============================================================
  {
    const ws = wb.addWorksheet('Registration Form');
    ws.columns = [{ width: 28 }, { width: 42 }, { width: 28 }, { width: 42 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'BIS PORTAL — REGISTRATION FORM');
    noteRow(ws, r++, 4, '* Mandatory Fields   |   Please fill carefully. Email cannot be changed later on the portal.');
    spacer(ws, r++, 4, 6);
    secHeader(ws, r++, 4, 'Registration Details');
    spacer(ws, r++, 4, 6);

    // Email — label A, value B-D merged
    lv1(ws, r++, 'Email *', reg.email);
    lv1(ws, r++, 'Password *', reg.password);
    spacer(ws, r++, 4, 4);
    // Name — A=label, B=salutation, C=first, D=last
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Name *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
    setCell(ws, r, 2, reg.salutation || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, reg.firstName || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 4, reg.lastName || '', { bg: 'FFFFFFFF', size: 10 });
    r++;
    lv1(ws, r++, 'Middle Name', reg.middleName || '');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Date of Birth *', reg.dob || '', 'Mobile Number *', reg.mobile ? '+91 ' + reg.mobile : '');
    lv2(ws, r++, 'Nationality *', reg.nationality || '', reg.nationality === 'Others' ? 'Specify Nationality' : '', reg.nationalityOther || '');
    lv2(ws, r++, 'ID Card Type *', reg.idCardType || '', 'ID Card Number *', reg.idCardNumber || '');
    lv1(ws, r++, 'Hint Question *', reg.hintQuestion || '');
    lv2(ws, r++, 'Hint Answer *', reg.hintAnswer || '', '', '');
    lv1(ws, r++, 'Government ID Card (Upload) *', getDoc(docs, 'registration_id_card'));
    spacer(ws, r++, 4, 6);
    infoRow(ws, r++, 4, 'NOTE: CAPTCHA is filled directly on the BIS portal — not required here.');

    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  // ============================================================
  // SHEET 2 — ORGANIZATION PROFILE
  // Col widths: A=28, B=38, C=28, D=38
  // ============================================================
  {
    const ws = wb.addWorksheet('Organization Profile');
    ws.columns = [{ width: 28 }, { width: 38 }, { width: 28 }, { width: 38 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'BIS CERTIFICATION LICENSE — ORGANIZATION PROFILE');
    noteRow(ws, r++, 4, '* Mandatory Fields   |   Incorrect details may lead to application rejection.');
    spacer(ws, r++, 4, 6);
    secHeader(ws, r++, 4, '1.  User Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'Registered Email *', org.registeredEmail || '', 'Registered Mobile Number *', org.registeredMobile || '');
    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '2.  Firm / Office Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'Firm Name *', org.firmName || '', 'CEO Name *', org.ceoName || '');
    lv1(ws, r++, 'Office Address *', [org.officeAddressLine1, org.officeAddressLine2].filter(Boolean).join(' / '));
    lv2(ws, r++, 'Country *', org.officeCountry || '', 'Address 1 *', org.officeAddr1 || '');
    lv2(ws, r++, 'Address 2 *', org.officeAddr2 || '', 'City *', org.officeCity || '');
    lv1(ws, r++, 'PIN code', org.officePIN || '');
    // Address proof type + doc filename
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Address Proof Document Type *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, org.officeAddrProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Address Proof Document *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const officeDoc = getDoc(docs, 'organization_office_addr_proof');
    setCell(ws, r, 4, officeDoc || '', { fg: officeDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
    lv2(ws, r++, 'Firm/Office Email *', org.officeEmail || '', 'Firm/Office Mobile Number', org.officeMobile || '');
    lv2(ws, r++, 'Landline STD Code', org.landlineSTD || '', 'Landline Number', org.landlineNumber || '');
    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '3.  Registration Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'Sector *', org.sector || '', 'Scale *', org.scale || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Proof of Establishment of Firm Document Type *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, org.estabProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Proof of Establishment of Firm *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const estabDoc = getDoc(docs, 'organization_estab_proof');
    setCell(ws, r, 4, estabDoc || '', { fg: estabDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
    lv2(ws, r++, 'Registration Number/Business License Number', org.regNumber || '', 'Date Of Registration', org.regDate || '');
    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '4.  Factory Details');
    spacer(ws, r++, 4, 6);
    lv1(ws, r++, 'Factory Address *', [org.factoryAddressLine1, org.factoryAddressLine2].filter(Boolean).join(' / '));
    lv2(ws, r++, 'Country *', org.factoryCountry || '', 'Address 1 *', org.factoryAddr1 || '');
    lv2(ws, r++, 'Address 2 *', org.factoryAddr2 || '', 'City *', org.factoryCity || '');
    lv1(ws, r++, 'PIN code', org.factoryPIN || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Address Proof Document Type *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, org.factoryAddrProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Address Proof Document *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const factDoc = getDoc(docs, 'organization_factory_addr_proof');
    setCell(ws, r, 4, factDoc || '', { fg: factDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
    lv2(ws, r++, 'Landline STD Code', org.factorySTD || '', 'Landline Number', org.factoryLandline || '');
    lv2(ws, r++, 'Manufacturer Email **', org.manufacturerEmail || '', 'Manufacturer Mobile Number', org.manufacturerMobile || '');
    spacer(ws, r++, 4, 6);
    noteRow(ws, r++, 4, '** Disclaimer: Manufacturer contact details must be accurate. Incorrect details will lead to application rejection.');
    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  addManagementSheet(wb, mgmt, docs, clientInfo);
  addManufacturingSheet(wb, mfg, docs, clientInfo);
  addPackagingSheet(wb, pkg, docs, clientInfo);
  addTestingSheet(wb, testing, docs, clientInfo);
  addTestReportSheet(wb, tr, docs, clientInfo);
  addDeclarationSheet(wb, decl, docs, clientInfo);
  addChecklistSheet(wb, checklist, docs, clientInfo);

  return wb;
}

async function generateExcelISI(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();

  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const office = fd.firmOffice || {};
  const factory = fd.factory || {};
  const standard = fd.standard || {};

  const clientInfo = `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`;

  // ============================================================
  // SHEET 1 — APPLICATION FORM (Firm/Office, Registration, Factory, Standard)
  // Col widths: A=30, B=38, C=30, D=38
  // ============================================================
  {
    const ws = wb.addWorksheet('Application Form');
    ws.columns = [{ width: 30 }, { width: 38 }, { width: 30 }, { width: 38 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'ISI (BIS STANDARD MARK) — APPLICATION FORM');
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, '1.  Firm / Office Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'Firm Name *', office.firmName || '', 'CEO Name *', office.ceoName || '');
    lv1(ws, r++, 'Office Address *', office.officeAddress || '');
    lv2(ws, r++, 'Country *', office.officeCountry || '', 'State *', office.officeState || '');
    lv2(ws, r++, 'District *', office.officeDistrict || '', 'City *', office.officeCity || '');
    lv2(ws, r++, 'PIN Code', office.officePIN || '', 'Registered Email *', office.registeredEmail || '');
    lv2(ws, r++, 'Office Email *', office.officeEmail || '', 'Registered Mobile No. *', office.officeMobile || '');
    lv2(ws, r++, 'Alternate Mobile No.', office.altMobile || '', 'Landline No.', office.landlineNumber || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Address Proof Document Type *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, office.officeAddrProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Address Proof Document *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const officeDoc = getDoc(docs, 'firmOffice_office_addr_proof');
    setCell(ws, r, 4, officeDoc || '', { fg: officeDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;

    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '2.  Registration Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'User ID', office.userId || '', 'Application ID', office.applicationId || '');
    lv2(ws, r++, 'Nature of Firm *', office.natureOfFirm || '', 'Scale *', office.scale || '');
    lv2(ws, r++, 'Sector *', office.sector || '', 'Women Entrepreneur *', office.womenEntrepreneur || '');
    lv2(ws, r++, 'Startup *', office.startup || '', 'Date of Registration', office.regDate || '');
    lv1(ws, r++, 'Registration Number', office.registrationNumber || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'GST Number *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
    setCell(ws, r, 2, office.gstNumber || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'GST Certificate *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10 });
    const gstDoc = getDoc(docs, 'firmOffice_gst_cert');
    setCell(ws, r, 4, gstDoc || '', { fg: gstDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
    lv1(ws, r++, 'PAN Number', office.panNumber || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Proof of Establishment of Firm *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, office.estabProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Proof of Establishment Document *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const estabDoc = getDoc(docs, 'firmOffice_estab_proof');
    setCell(ws, r, 4, estabDoc || '', { fg: estabDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;
    lv1(ws, r++, 'Business Licence Number', office.businessLicenceNumber || '');

    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '3.  Factory Details');
    spacer(ws, r++, 4, 6);
    lv2(ws, r++, 'Same as Office Address? *', factory.sameAsOffice || '', '', '');
    lv1(ws, r++, 'Factory Address *', factory.factoryAddress || '');
    lv2(ws, r++, 'Country *', factory.country || '', 'State *', factory.state || '');
    lv2(ws, r++, 'District *', factory.district || '', 'City *', factory.city || '');
    lv2(ws, r++, 'PIN Code', factory.pin || '', 'Landline Number', factory.landlineNumber || '');
    lv2(ws, r++, 'Factory Email *', factory.email || '', 'Registered Email', factory.registeredEmail || '');
    lv2(ws, r++, 'Registered Mobile No.', factory.mobile || '', 'Alternate Mobile No.', factory.altMobile || '');
    lv2(ws, r++, 'Latitude', factory.latitude || '', 'Longitude', factory.longitude || '');
    lv1(ws, r++, 'SEZ (Special Economic Zone)? *', factory.sez || '');
    ws.getRow(r).height = 20;
    setCell(ws, r, 1, 'Address Proof Document Type *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    setCell(ws, r, 2, factory.addrProofType || '', { bg: 'FFFFFFFF', size: 10 });
    setCell(ws, r, 3, 'Factory Address Proof *', { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true });
    const factDoc = getDoc(docs, 'factory_addr_proof');
    setCell(ws, r, 4, factDoc || '', { fg: factDoc ? 'FF000000' : 'FFFF0000', bg: 'FFFFFFFF', size: 10 });
    r++;

    spacer(ws, r++, 4, 8);
    secHeader(ws, r++, 4, '4.  Indian Standard & Scheme of Inspection');
    spacer(ws, r++, 4, 6);
    lv1(ws, r++, 'Knows Applicable Indian Standard? *', standard.knowsStandard || '');
    if (docs?.template || standard.knowsStandard === 'Yes') {
      lv1(ws, r++, 'Indian Standard *', standard.indianStandard || '');
    }
    lv1(ws, r++, 'Accepts Scheme of Inspection & Testing (SIT)? *', standard.acceptsSIT || '');

    spacer(ws, r++, 4, 6);
    secHeader2(ws, r++, 4, '5.  Product Variety');
    spacer(ws, r++, 4, 5);

    const varietyRows = (standard.rows || []).map(row => ({
      variety: row.variety || '',
      doc: getDoc(docs, `standard_variety_${row.id}`),
    }));

    r = drawTable(ws, r, [
      { col: 1, label: 'Variety Applied For *', key: 'variety', merge: 2 },
      { col: 3, label: 'Upload Supporting Documents\n(write filename) *', key: 'doc', merge: 2 },
    ], varietyRows, 4);

    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  addManagementSheet(wb, fd.management || {}, docs, clientInfo);
  addManufacturingSheet(wb, fd.manufacturing || {}, docs, clientInfo);
  addPackagingSheet(wb, fd.packaging || {}, docs, clientInfo);
  addTestingSheet(wb, fd.testing || {}, docs, clientInfo);
  addTestReportSheet(wb, fd.testReport || {}, docs, clientInfo);
  addDeclarationSheet(wb, fd.declaration || {}, docs, clientInfo);
  addChecklistSheet(wb, fd.checklist || {}, docs, clientInfo);

  return wb;
}

async function generateExcelCRS(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();

  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const checklist = fd.checklist || {};
  const account = fd.account || {};
  const address = fd.address || {};
  const product = fd.product || {};
  const brand = fd.brand || {};
  const mgmt = fd.management || {};
  const contact = fd.contact || {};
  const air = fd.air || {};
  const uploads = fd.uploads || {};
  const testReq = fd.testRequest || {};
  const clientInfo = `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`;

  // Same rows as client/src/pages/portal/crs/DocumentChecklist.jsx
  const CHECKLIST_DOCS = [
    { no: 1, doc: 'Brand Registration Certificate(s)', requirement: 'Mandatory' },
    { no: 2, doc: 'Brand Authorization Letter (only when the brand is declared as owned by Others)', requirement: 'Optional' },
    { no: 3, doc: 'Authorization from Factory CEO/MD/Head for Filling and Signing Form-1', requirement: 'Mandatory' },
    { no: 4, doc: 'Authorization Letter from CEO/Top Management of AIR Firm', requirement: 'Mandatory' },
    { no: 5, doc: 'ID Card of Authorized Signatory of AIR', requirement: 'Mandatory' },
    { no: 6, doc: 'Raw Materials/Components', requirement: 'Mandatory' },
  ];

  // ============================================================
  // SHEET 1 — ORGANIZATION REGISTRATION
  // ============================================================
  {
    let ws = wb.addWorksheet('Organization Registration');
    ws.columns = [{ width: 28 }, { width: 42 }, { width: 28 }, { width: 42 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'BIS CRS APPLICATION — ORGANIZATION REGISTRATION');
    // Same order and wording as the form (client/src/pages/portal/crs/RegistrationDetails.jsx)
    secHeader(ws, r++, 4, 'Important Notes');
    noteRow(ws, r++, 4, '• Every applicant needs to register.');
    noteRow(ws, r++, 4, '• Please ensure that you have gone through the Registration Guidelines.');
    noteRow(ws, r++, 4, '• Password should contain uppercase letters, lowercase letters, numbers and special characters.');
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Applicant Type');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Applicant Type *', docs.template ? '' : account.applicantType || 'Applicant under CRS');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Basic Details');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'User Name *', account.userName || '', 'Email *', account.email || '');
    lv2(ws, r++, 'Password *', account.password || '', 'Confirm Password *', account.confirmPassword || '');
    lv2(ws, r++, 'Salutation *', account.salutation || '', 'Name *', account.name || '');
    lv2(ws, r++, 'Designation', account.designation || '', 'Mobile No. *', account.mobile || '');
    lv1(ws, r++, 'Company URL', account.companyUrl);
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Manufacturer Unit Details');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Manufacturing Unit Name *', account.unitName);
    spacer(ws, r++, 4, 6);

    const addressRows = (p) => {
      lv1(ws, r++, 'Email *', address[p + 'Email']);
      lv1(ws, r++, 'Address *', address[p + 'Address'], 4, 60);
      lv2(ws, r++, 'Country *', address[p + 'Country'] || (docs.template ? '' : 'India'), 'State *', address[p + 'State'] || '');
      lv2(ws, r++, 'Zip Code *', address[p + 'Zip'] || '', 'Fax No.', address[p + 'Fax'] || '');
      lv1(ws, r++, 'Contact No. *', address[p + 'Contact']);
    };
    secHeader(ws, r++, 4, 'Address of the Manufacturing Unit (Product manufactured by)');
    spacer(ws, r++, 4, 4);
    addressRows('mfg');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Address for Correspondence');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Same as Manufacturing Unit Address', docs.template ? '' : address.sameAsManufacturing ? 'Yes' : 'No');
    addressRows('corr');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Correspondence Address');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Correspondence Address *', docs.template ? '' : address.correspondenceSelection || 'Office');
    lv1(ws, r++, 'Address Authentication of Manufacturing Unit *', getDoc(docs, 'address_auth_doc'), 4, 34);
    noteRow(ws, r++, 4, '(.pdf file of upto 20 MB)   Note: For proof of name and address of manufacturing unit, kindly upload a valid government issued document in which name and address of the manufacturing unit to be clearly reflected along with reflection of manufacturing activity for products related to Registration Scheme. Documents like ISO certificates may be submitted in addition to above, if scope of manufacturing is not clear from above mentioned document. However only ISO document will not be accepted for the purpose of address proof.', 64);
    ws.getRow(r - 1).getCell(1).alignment = { wrapText: true, vertical: 'middle' };
    lv1(ws, r++, 'Type of Document *', address.addrProofDocType);
    spacer(ws, r++, 4, 6);


  }

  // ============================================================
  // TEST REQUEST — as on the BIS CRS portal's "Generate Test Request" page (client/src/pages/portal/crs/TestRequest.jsx)
  // ============================================================
  {
    const ws = wb.addWorksheet('Test Request');
    ws.columns = [32, 42, 28, 42, 16, 22, 30].map(width => ({ width })); // columns 5-7 only for the models table
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'BIS CRS APPLICATION — TEST REQUEST');
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);
    secHeader(ws, r++, 4, 'Generate Test Request');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Dated *', docs.template ? '' : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-'));
    lv1(ws, r++, 'Name of Manufacturer *', docs.template ? '(same as Manufacturing Unit Name on Organization Registration)' : account.unitName);
    lv1(ws, r++, 'Manufacturer Address *', docs.template ? '(same as Address of the Manufacturing Unit on Organization Registration)'
      : [address.mfgAddress, address.mfgState, address.mfgCountry || 'India', address.mfgZip, address.mfgContact].filter(Boolean).join(', '), 4, 40);
    lv1(ws, r++, 'Request Generated For *', testReq.requestFor, 4, 30);
    if (docs.template) noteRow(ws, r++, 4, 'Note: Select MAIN for complete testing of a new product (skip the next 3 rows). Select SUCCESSIVE for a series addition, brand addition, CCL update, or a revision / amendment of the Indian Standard, then fill the next 3 rows.', 30);
    lv1(ws, r++, 'Successive Type (only if SUCCESSIVE)', testReq.successiveType);
    lv1(ws, r++, 'Is Test Request Number available * (only if SUCCESSIVE)', testReq.trnAvailable, 4, 30);
    lv1(ws, r++, 'Test Request Number (only if YES)', testReq.trnNumber);
    lv1(ws, r++, 'Indian Standard *', testReq.indianStandard);
    lv1(ws, r++, 'Product Category *', testReq.productCategory, 4, 30);
    lv1(ws, r++, 'Product Name *', testReq.productName, 4, 30);
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Brand Details');
    spacer(ws, r++, 4, 4);
    // First row is the lead brand (the one tested); add more Series Brand rows as needed
    const brandNames = docs.template ? Array(6).fill('') : testReq.brands?.length ? testReq.brands : [''];
    const brandRows = [r + 1, r + brandNames.length]; // first and last brand name row, for the model table's Brand Name dropdown
    r = drawTable(ws, r, [
      { col: 1, label: 'S.No', key: 'no' },
      { col: 2, label: 'Brand', key: 'type' },
      { col: 3, label: 'Brand Name', key: 'name', merge: 2 },
    ], brandNames.map((name, i) => ({ no: i + 1, type: i ? 'Series Brand' : 'Lead Brand (Which is to be tested) *', name })), 4);
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 7, 'In case of multiple model(s), add separately.');
    spacer(ws, r++, 7, 4);
    r = drawTable(ws, r, [
      { col: 1, label: 'S.No', key: 'no' },
      { col: 2, label: 'Model', key: 'model' },
      { col: 3, label: 'Model Type (Lead/Series)', key: 'type' },
      { col: 4, label: 'Brand Name', key: 'brand' },
      { col: 5, label: 'Rating', key: 'rating' },
      { col: 6, label: 'Quantity (Mandatory for Lead Model)', key: 'quantity' },
      { col: 7, label: 'Serial Number (In case of multiple sample unit, kindly use comma)', key: 'serials' },
    ], docs.template ? Array.from({ length: 10 }, (_, i) => ({ no: i + 1 }))
      : (testReq.models || []).filter(m => m.model).map((m, i) => ({ no: i + 1, ...m, brand: (m.brands || []).join(', ') })), 7);
    if (docs.template) {
      // Brand Name: pick from the Brand Details names above, or type several separated by commas
      for (let row = r - 10; row < r; row++) ws.getCell(row, 4).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: false,
        formulae: [`$C$${brandRows[0]}:$C$${brandRows[1]}`], showInputMessage: true, promptTitle: 'Brand Name', prompt: 'Pick a brand from Brand Details, or type several separated by commas' };
    }
    noteRow(ws, r++, 7, 'One row per model. Quantity is required for the Lead model. Separate serial numbers with commas.');
    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  // ============================================================
  // SHEET 2 — REQUIRED DOCUMENTS
  // ============================================================
  {
    const { ws, r: top } = pesoTab(wb.getWorksheet('Organization Registration'), 'Required Documents', 'Required Documents', 4, 'BIS CRS APPLICATION — REQUIRED DOCUMENTS');
    let r = top;
    spacer(ws, r++, 4, 4);
    const start = r;
    r = drawTable(ws, r, [
      { col: 1, label: 'Document', key: 'doc', merge: 2 },
      { col: 3, label: 'Requirement', key: 'requirement' },
      { col: 4, label: 'Status', key: 'status' },
    ], CHECKLIST_DOCS.map(d => ({ doc: `${d.no}. ${d.doc}`, requirement: d.requirement, status: checklist[String(d.no)] || '' })), 4);
    for (let i = start + 1; i < r; i++) ws.getRow(i).height = 32;
    spacer(ws, r++, 4, 6);
  }

  // ============================================================
  // SHEET 3 — FORM-I: product, brand, management, contact and AIR on one sheet.
  // Six columns so the brand table fits; label/answer rows span all six.
  // ============================================================
  {
    const ws = wb.addWorksheet('FORM-I');
    ws.columns = [26, 24, 24, 26, 22, 22].map(width => ({ width }));
    const N = 6;
    const LABEL = { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'right', size: 10, wrap: true };
    const pair = (row, l1, v1, l2, v2, h = 20) => {
      ws.getRow(row).height = Math.max(fitLabel(ws, 1, l1, h), fitLabel(ws, 4, l2, h));
      setCell(ws, row, 1, l1, LABEL);
      mergeSet(ws, row, 2, row, 3, v1 ?? '', { size: 10 });
      setCell(ws, row, 4, l2, LABEL);
      mergeSet(ws, row, 5, row, 6, v2 ?? '', { size: 10 });
    };
    const section = (title) => { secHeader(ws, r++, N, title); spacer(ws, r++, N, 4); };
    let r = 1;
    spacer(ws, r++, N, 8);
    titleRow(ws, r++, N, 'BIS CRS APPLICATION — FORM-I');
    noteRow(ws, r++, N, '* Mandatory Fields');
    spacer(ws, r++, N, 6);

    section('Product Details');
    pair(r++, 'Selection Mode *', docs.template ? '' : product.mode === 'standard' ? 'Indian Standard Wise' : 'Product Category Wise', 'Product Category', product.productCategory || '');
    pair(r++, 'Product Name *', product.productName || '', 'Indian Standard *', product.indianStandard || '');
    lv1(ws, r++, 'Sub Category', product.subCategory || '', N);
    spacer(ws, r++, N, 6);

    section('Brand Details');
    // Same columns as the form's brand table; a blank template names the upload each row needs
    const brandRows = docs.template ? [1, 2, 3].map(() => ({ cert: '⬆ Upload Brand Registration Certificate' })) : (brand.rows || []).map(row => ({
      brandName: row.brandName || '', cert: getDoc(docs, `brand_cert_${row.id}`),
      ownedBy: row.ownedBy || '', registered: row.registered || '', registrationDate: row.registrationDate || '',
    }));
    r = drawTable(ws, r, [
      { col: 1, label: 'Brand Name', key: 'brandName' },
      { col: 2, label: 'Brand Registration Certificate', key: 'cert', merge: 2 },
      { col: 4, label: 'Owned By', key: 'ownedBy' },
      { col: 5, label: 'Is Brand Name/Trade Mark Registered?', key: 'registered' },
      { col: 6, label: 'Registration Date', key: 'registrationDate' },
    ], brandRows, N);
    spacer(ws, r++, N, 6);

    const people = (title, rows) => {
      section(title);
      r = drawTable(ws, r, [
        { col: 1, label: 'S.No.', key: 'sno' },
        { col: 2, label: 'Name', key: 'name', merge: 2 },
        { col: 4, label: 'Designation', key: 'designation', merge: 3 },
      ], (rows || []).map((row, i) => ({ sno: i + 1, name: row.name || '', designation: row.designation || '' })), N);
      spacer(ws, r++, N, 6);
    };
    people('Top Management Details', mgmt.topRows);
    people('Technical Management Details', mgmt.techRows);

    section('Contact Person');
    pair(r++, 'Name *', contact.name || '', 'Designation *', contact.designation || '');
    pair(r++, 'Mobile Number *', contact.mobile || '', 'Email *', contact.email || '');
    lv1(ws, r++, 'Fax', contact.fax, N);
    spacer(ws, r++, N, 6);

    section('Manufacturer Details');
    lv1(ws, r++, 'Firm Name', account.unitName, N);
    lv1(ws, r++, 'Firm Address', address.mfgAddress, N, 40);
    spacer(ws, r++, N, 6);

    section('AIR / Authorized Signatory');
    lv1(ws, r++, 'Representative Scenario *', air.scenario, N, 48);
    pair(r++, 'Firm Name *', air.repFirmName || '', 'Firm Address *', air.repFirmAddress || '');
    pair(r++, 'Aadhar Number', air.aadharNumber || '', 'Govt. Issued Document', air.govtDocType || '');
    lv1(ws, r++, 'Document Number', air.govtDocNumber, N);
    pair(r++, 'Person Name', air.personName || '', 'Designation', air.personDesignation || '');
    pair(r++, 'Mobile Number', air.personMobile || '', 'Email', air.personEmail || '');
    pair(r++, 'State', air.state || '', 'Zip Code/Pin', air.zipCode || '');

    spacer(ws, r++, N, 5);
    mergeSet(ws, r, 1, r, N, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  // ============================================================
  // SHEET 4 — UPLOADS & DECLARATION
  // ============================================================
  {
    const ws = wb.addWorksheet('Upload Documents');
    ws.columns = [{ width: 40 }, { width: 40 }, { width: 28 }, { width: 42 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'BIS CRS APPLICATION — UPLOAD DOCUMENTS');
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Upload Documents');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Authorization from Factory CEO/MD/Head', getDoc(docs, 'uploads_ceo_auth'));
    lv1(ws, r++, 'Raw Materials/Components', getDoc(docs, 'uploads_raw_materials'));
    lv1(ws, r++, 'Authorization Letter from AIR Firm CEO/Top Mgmt', getDoc(docs, 'uploads_air_ceo_auth'));
    lv1(ws, r++, 'In-house Testing Facility?', uploads.inHouseTesting);
    lv1(ws, r++, 'Complete Manufacturing Facility?', uploads.completeManufacturing);
    lv1(ws, r++, 'ID Card of Authorized Signatory of AIR', getDoc(docs, 'uploads_air_id_card'));
    lv1(ws, r++, 'Other Document', getDoc(docs, 'uploads_other'));
    lv1(ws, r++, 'Factory Address Proof / Business License', getDoc(docs, 'uploads_factory_proof'));

    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  return wb;
}

async function generateExcelWPC(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();

  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const checklist = fd.checklist || {};
  const sr = fd.serviceRequest || {};
  const auth = fd.authorization || {};

  const clientInfo = `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`;

  const CHECKLIST_DOCS = [
    { no: 1, doc: 'Product Technical Catalogue' },
    { no: 2, doc: 'Authorization Letter' },
    { no: 3, doc: 'RF Test Report' },
  ];

  // ============================================================
  // SHEET 1 — SERVICE REQUEST FORM
  // ============================================================
  {
    let ws = wb.addWorksheet('Document Checklist');
    ws.columns = [{ width: 28 }, { width: 42 }, { width: 28 }, { width: 42 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'WPC — DOCUMENT CHECKLIST');
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Documents Required for WPC ETA Certification');
    spacer(ws, r++, 4, 4);
    CHECKLIST_DOCS.forEach(d => {
      const status = checklist[String(d.no)] || '';
      lv2(ws, r++, `${d.no}. ${d.doc}`, status, '', '', 28);
    });
    spacer(ws, r++, 4, 6);

    ({ ws, r } = pesoTab(ws, 'Service Request Form', 'Request Details', 4, 'WPC — SERVICE REQUEST FORM'));
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Manufacturer/Factory Name *', sr.manufacturerName, 4, 24);
    lv1(ws, r++, 'Report to be Issued in the Name & Address *', sr.reportIssuedTo, 4, 32);
    lv1(ws, r++, 'Bill to be issued in the Name & Address with GST Number *', sr.billToAddress, 4, 32);
    lv1(ws, r++, 'Delivery of Reports *', sr.deliveryOfReports);
    spacer(ws, r++, 4, 6);

    secHeader2(ws, r++, 4, 'Sample Details');
    spacer(ws, r++, 4, 4);
    const sampleRows = (sr.sampleRows || []).map(row => ({
      sampleDetails: row.sampleDetails || '',
      noOfSamples: row.noOfSamples || '',
      qty: row.qty || '',
      testsRequired: row.testsRequired || '',
      protocolIS: row.protocolIS || '',
    }));
    r = drawTable(ws, r, [
      { col: 1, label: 'Sample Details', key: 'sampleDetails' },
      { col: 2, label: 'No. of Samples', key: 'noOfSamples' },
      { col: 3, label: 'Qty.', key: 'qty' },
      { col: 4, label: 'Test(s) Required (complete tests)', key: 'testsRequired' },
      { col: 5, label: '', key: '' },
    ], sampleRows, 4);
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Protocol to be used/IS', (sr.sampleRows || []).map(row => row.protocolIS).filter(Boolean).join('; '));
    spacer(ws, r++, 4, 6);

    secHeader2(ws, r++, 4, 'Product Details');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Product', sr.product || '', 'Model No.', sr.modelNo || '');
    lv2(ws, r++, 'Model Name', sr.modelName || '', 'Brand', sr.brand || '');
    lv2(ws, r++, 'Input Current', sr.inputCurrent || '', 'Output Current', sr.outputCurrent || '');
    lv2(ws, r++, 'Input Voltage', sr.inputVoltage || '', 'Output Voltage', sr.outputVoltage || '');
    lv2(ws, r++, 'Lead Model', sr.leadModel || '', 'Identification if any', sr.identification || '');
    lv1(ws, r++, 'Any other Instruction', sr.otherInstruction || '', 4, 28);
    spacer(ws, r++, 4, 6);

    secHeader2(ws, r++, 4, 'Sign-off');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Name & Signature *', sr.signatoryName || '', 'Date *', sr.signDate || '');
    lv1(ws, r++, 'Stamp', getDoc(docs, 'serviceRequest_stamp'));

    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  // ============================================================
  // SHEET 2 — AUTHORIZATION FORMAT
  // ============================================================
  {
    const ws = wb.addWorksheet('Authorization Format');
    ws.columns = [{ width: 28 }, { width: 42 }, { width: 28 }, { width: 42 }];
    let r = 1;
    spacer(ws, r++, 4, 8);
    titleRow(ws, r++, 4, 'WPC — AUTHORIZATION CUM AGREEMENT');
    spacer(ws, r++, 4, 6);
    mergeSet(ws, r, 1, r, 4, auth.letterHead || '[ Company Letter Head ]', { bold: true, fg: 'FF1F5C99', bg: 'FFFFFFFF', size: 14, align: 'center' });
    ws.getRow(r).height = 28;
    r++;
    mergeSet(ws, r, 1, r, 4, 'Authorization cum Agreement Between', { bold: true, fg: 'FF000000', bg: 'FFFFFFFF', size: 11, align: 'center' });
    r++;
    spacer(ws, r++, 4, 6);
    noteRow(ws, r++, 4, '* Mandatory Fields');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Manufacturer');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, "Manufacturer's Name *", auth.manufacturerName);
    lv1(ws, r++, 'Address *', auth.manufacturerAddress, 4, 28);
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Indian Representative');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'Indian Representative Company Name *', auth.repCompanyName, 4, 28);
    lv1(ws, r++, 'Address *', auth.repAddress, 4, 28);
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Equipment Details');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Model *', auth.model || '', 'Product Name *', auth.productName || '');
    spacer(ws, r++, 4, 6);

    secHeader(ws, r++, 4, 'Supporting Documents');
    spacer(ws, r++, 4, 4);
    lv1(ws, r++, 'RF Test Reports *', getDoc(docs, 'authorization_rf_test_reports'));
    lv1(ws, r++, 'Lab Accreditation Certificate *', getDoc(docs, 'authorization_lab_accreditation'));
    spacer(ws, r++, 4, 6);

    secHeader2(ws, r++, 4, 'On behalf of Manufacturer');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Authorized Representative Name *', auth.mfgSignatoryName || '', 'Designation *', auth.mfgSignatoryDesignation || '', 28);
    lv1(ws, r++, 'Place *', auth.mfgPlace);
    lv1(ws, r++, 'Sign and Stamp', getDoc(docs, 'authorization_mfg_sign_stamp'));
    spacer(ws, r++, 4, 6);

    secHeader2(ws, r++, 4, 'On behalf of Indian Representative');
    spacer(ws, r++, 4, 4);
    lv2(ws, r++, 'Authorized Representative Name *', auth.repSignatoryName || '', 'Designation *', auth.repSignatoryDesignation || '', 28);
    lv1(ws, r++, 'Place *', auth.repPlace);
    lv1(ws, r++, 'Sign and Stamp', getDoc(docs, 'authorization_rep_sign_stamp'));

    spacer(ws, r++, 4, 5);
    mergeSet(ws, r, 1, r, 4, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });
  }

  return wb;
}

// Section B rows → the upload shown when that row is "Yes (changed)"; keys must match SelfComplianceReport.jsx
const SC_CHANGE_DOCS = {
  managementChange: ['selfCompliance_management_details', 'Updated Top Management Details'],
  technicalPersonnelChange: ['selfCompliance_technical_personnel', 'Updated Technical Persons Details'],
  manufacturingMachineryChange: ['selfCompliance_machinery_list', 'Manufacturing Machinery List'],
  manufacturingProcessChange: ['selfCompliance_process_flow_chart', 'Manufacturing Process Flow Chart'],
  factoryLayoutChange: ['selfCompliance_factory_layout', 'Layout Plan of Factory'],
  testEquipmentChange: ['selfCompliance_testing_equipment', 'Testing Equipment List'],
  labelChange: ['selfCompliance_form_of_label', 'Form of Label'],
};

async function generateExcelISIRenewal(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();

  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const checklist = fd.checklist || {};
  const cert = fd.certificate || {};
  const production = fd.production || {};
  const advanceFeePaid = fd.advanceFeePaid || {};
  const renewal = fd.renewal || {};
  const authentication = fd.authentication || {};
  const selfCompliance = fd.selfCompliance || {};
  const consignee = fd.consignee || {};
  const fee = fd.fee || {};
  const contact = fee.contact || {};

  const clientInfo = `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`;

  const numOf = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const a = numOf(renewal.actualMarkingFee);
  const b = numOf(renewal.remainingDues);
  const c = numOf(renewal.advanceMinMarkingFee);
  const e = numOf(renewal.advanceFeePaidAmount);

  // Ticked boxes; a blank template leaves them empty
  const yesNo = v => (docs?.template ? '' : v ? 'Yes' : 'No');
  const NC = 9;
  let ws = wb.addWorksheet('Document Checklist');
  ws.columns = [
    { width: 30 }, { width: 18 }, { width: 16 }, { width: 16 }, { width: 18 }, { width: 16 }, { width: 18 }, { width: 18 }, { width: 16 },
    { width: 16 }, { width: 22 }, { width: 12 }, { width: 10 }, { width: 14 }, { width: 14 }, { width: 14 },
  ];
  let r = 1;
  spacer(ws, r++, NC, 8);
  titleRow(ws, r++, NC, 'ISI LICENSE RENEWAL APPLICATION');
  noteRow(ws, r++, NC, '* Mandatory Fields');
  spacer(ws, r++, NC, 6);

  secHeader(ws, r++, NC, 'Document Checklist');
  spacer(ws, r++, NC, 4);
  lv2(ws, r++, "1. Authentication by Chartered Accountant / Affidavit-Undertaking", checklist['1'] || '', '', '', 28);
  lv2(ws, r++, '2. Section A Change Documents (Self Compliance Report)', checklist['2'] || '', '', '', 28);
  lv2(ws, r++, '3. Hygienic Conditions Checklist (Self Compliance Report)', checklist['3'] || '', '', '', 28);
  lv2(ws, r++, '4. Subcontracted Lab Test Reports (Self Compliance Report)', checklist['4'] || '', '', '', 28);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Certificate Details', 'Certificate Details', NC));
  spacer(ws, r++, NC, 4);
  lv2(ws, r++, 'CM/L Number *', cert.cmlNumber || '', 'Firm Name *', cert.firmName || '');
  lv2(ws, r++, 'Product *', cert.product || '', 'Brand', cert.brand || '');
  lv1(ws, r++, 'Full Factory Address', cert.factoryAddress, NC);
  lv1(ws, r++, 'Full Office Address', cert.officeAddress, NC);
  lv2(ws, r++, 'IS No *', cert.isNumber || '', 'Validity *', cert.validity || '');
  lv1(ws, r++, 'Status', cert.status || '');
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Production Return Details', 'Production Return Details', NC));
  spacer(ws, r++, NC, 4);
  lv2(ws, r++, 'Advance Marking Fee Period — From', production.advanceFeePeriodFrom || '', 'To', production.advanceFeePeriodTo || '');
  spacer(ws, r++, NC, 4);
  const productionRows = (production.rows || []).map(row => ({
    brandName: row.brandName || '', fromDate: row.fromDate || '', toDate: row.toDate || '',
    productionQuantity: row.productionQuantity || '', productionValue: row.productionValue || '',
    productionMarked: row.productionMarked || '', productionMarkedPct: row.productionMarkedPct || '',
    productionValueByCA: row.productionValueByCA || '', markingFee: row.markingFee || '',
  }));
  r = drawTable(ws, r, [
    { col: 1, label: 'Brand Name', key: 'brandName' },
    { col: 2, label: 'From Date', key: 'fromDate' },
    { col: 3, label: 'To Date', key: 'toDate' },
    { col: 4, label: 'Production Quantity', key: 'productionQuantity' },
    { col: 5, label: 'Production Value', key: 'productionValue' },
    { col: 6, label: 'Production Marked', key: 'productionMarked' },
    { col: 7, label: 'Production Marked %', key: 'productionMarkedPct' },
    { col: 8, label: 'Production Value By CA', key: 'productionValueByCA' },
    { col: 9, label: 'Marking Fee', key: 'markingFee' },
  ], productionRows, NC);
  spacer(ws, r++, NC, 6);

  secHeader2(ws, r++, NC, 'Unit of Production');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'Total production of the article(s) licensed for certification marking *', production.totalProductionLicensed, NC);
  lv1(ws, r++, 'Total production of the article(s) Confirming to Indian Standard *', production.totalProductionConforming, NC);
  subLabel(ws, r++, NC, 'Production covered with BIS Certification Mark and its approximate value');
  lv1(ws, r++, 'Quantity (In the terms of Unit Defined) *', production.coveredQuantity, NC);
  lv1(ws, r++, 'Value Rs. *', production.coveredValue, NC);
  lv1(ws, r++, 'Quantity not covered with BIS Certification Mark (In the terms of Unit Defined)', production.notCoveredQuantity, NC);
  lv1(ws, r++, 'Reason(s) for non-coverage', production.notCoveredReason, NC);
  lv1(ws, r++, 'Brief information regarding difficulties if any, experienced in operating of BIS Licence *', production.difficulties, NC, 32);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Advance Marking Fee Paid', 'Details of the Advance Marking Fee Paid During the Period', NC));
  spacer(ws, r++, NC, 4);
  const feePaidRows = (advanceFeePaid.rows || []).map(row => ({
    transactionNumber: row.transactionNumber || '', receipt: row.receipt || '', transactionDate: row.transactionDate || '',
    duration: row.duration || '', feeType: row.feeType || '', amount: row.amount || '', amountInDefault: row.amountInDefault || '',
  }));
  r = drawTable(ws, r, [
    { col: 1, label: 'Transaction Number', key: 'transactionNumber' },
    { col: 2, label: 'Receipt', key: 'receipt' },
    { col: 3, label: 'Transaction Date', key: 'transactionDate' },
    { col: 4, label: 'Duration', key: 'duration' },
    { col: 5, label: 'Fee Type', key: 'feeType' },
    { col: 6, label: 'Amount', key: 'amount' },
    { col: 7, label: 'Amount in Default', key: 'amountInDefault' },
  ], feePaidRows, 7);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Renewal Details', 'Renewal Details', NC));
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'Select Renewal Period * (up to 5 years)', renewal.renewalPeriod || '', NC);
  lv1(ws, r++, '(A) Actual Marking Fee of the previous period *', renewal.actualMarkingFee, NC);
  lv1(ws, r++, '(B) Remaining Dues *', renewal.remainingDues, NC);
  lv1(ws, r++, '(C) Advance Minimum Marking Fee for the next period *', renewal.advanceMinMarkingFee, NC);
  lv1(ws, r++, '(D) Marking Fee applicable (A + B)', docs?.template ? '' : a + b, NC);
  spacer(ws, r++, NC, 6);

  secHeader2(ws, r++, NC, 'Calculation of Applicable Marking Fees');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, '(E) Advance Marking Fee paid', renewal.advanceFeePaidAmount, NC);
  lv1(ws, r++, 'Total Marking Fee payable (A + B + C - E)', docs?.template ? '' : a + b + c - e, NC);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Authentication & Declaration', 'Disclaimer', NC));
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'Authentication by CA or Affidavit/Undertaking *', getDoc(docs, 'authentication_ca_affidavit'), NC);
  spacer(ws, r++, NC, 6);

  secHeader2(ws, r++, NC, 'Declaration & Notice');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'I Agree', yesNo(authentication.agreed), NC);
  lv2(ws, r++, 'Authorised Signatory', authentication.signatoryName || '', 'Designation', authentication.signatoryDesignation || '');
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Self Compliance Report', 'Self Compliance Report — Section A: Changes in Organization Profile', NC));
  spacer(ws, r++, NC, 4);
  lv2(ws, r++, 'Organization Details *', selfCompliance.orgChange === 'yes' ? 'Yes' : selfCompliance.orgChange === 'no' ? 'No' : '', 'Contact Details *', selfCompliance.contactChange === 'yes' ? 'Yes' : selfCompliance.contactChange === 'no' ? 'No' : '');
  lv1(ws, r++, 'Brand Detail *', selfCompliance.brandChange === 'yes' ? 'Yes' : selfCompliance.brandChange === 'no' ? 'No' : '', NC);
  lv1(ws, r++, 'Section A Change Documents', getDoc(docs, 'selfCompliance_sectionA_docs'), NC);
  spacer(ws, r++, NC, 6);

  secHeader(ws, r++, NC, 'Section B: Manpower, Manufacturing and Testing Infrastructure');
  spacer(ws, r++, NC, 4);
  [
    ['managementChange', 'Management Details *'], ['technicalPersonnelChange', 'Technical Personnel Details *'],
    ['manufacturingMachineryChange', 'Manufacturing Machinery Details *'], ['manufacturingProcessChange', 'Manufacturing Process Details *'],
    ['factoryLayoutChange', 'Factory Layout Plan *'], ['testEquipmentChange', 'Test Equipment Details *'],
    ['labelChange', 'Form Of Label *'], ['weeklyOffChange', 'Update Weekly Off *'],
    ['installedCapacityChange', 'Change in Installed Capacity *'],
  ].forEach(([key, label]) => {
    const v = selfCompliance[key];
    lv1(ws, r++, label, v === 'yes' ? 'Yes' : v === 'no' ? 'No' : '', NC);
    const doc = SC_CHANGE_DOCS[key];
    if (doc) lv1(ws, r++, `  ↳ ${doc[1]}`, getDoc(docs, doc[0]), NC);
    if (key === 'weeklyOffChange' && (docs?.template || v === 'yes')) lv1(ws, r++, '  ↳ Updated Weekly Off Day(s)', selfCompliance.weeklyOffDays, NC);
    if (key === 'installedCapacityChange' && (docs?.template || v === 'yes')) lv1(ws, r++, '  ↳ New Installed Capacity', selfCompliance.newInstalledCapacity, NC);
  });
  spacer(ws, r++, NC, 6);

  secHeader(ws, r++, NC, 'Section C: Compliance Information');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, '1. Standard Implementation', selfCompliance.standardImplementation === 'implemented' ? 'Implemented current version' : selfCompliance.standardImplementation === 'inProcess' ? 'In process of implementation' : '', NC);
  lv1(ws, r++, '2. Completed action & reported compliance on BIS instructions', yesNo(selfCompliance.instructionsCompliance), NC);
  lv1(ws, r++, '3. Hygienic Conditions', selfCompliance.hygienicConditions === 'maintained' ? 'Maintained' : selfCompliance.hygienicConditions === 'notApplicable' ? 'Not Applicable' : '', NC);
  lv1(ws, r++, 'Hygienic Conditions Checklist', getDoc(docs, 'selfCompliance_hygienic_checklist'), NC);
  lv1(ws, r++, '4. Change in Raw Material Details *', selfCompliance.rawMaterialChange === 'yes' ? 'Yes' : selfCompliance.rawMaterialChange === 'no' ? 'No' : '', NC);
  lv1(ws, r++, 'Raw Material Details', getDoc(docs, 'selfCompliance_raw_material'), NC);
  lv1(ws, r++, 'SIT Documents (Test Reports / Records)', getDoc(docs, 'selfCompliance_sit_records'), NC);
  lv1(ws, r++, '5. Change in Scheme of Inspection and Testing *', selfCompliance.sitChange === 'yes' ? 'Yes' : selfCompliance.sitChange === 'no' ? 'No' : '', NC);
  lv1(ws, r++, 'Subcontracted Lab Test Reports', getDoc(docs, 'selfCompliance_sit_reports'), NC);
  lv1(ws, r++, '6. Storage/Packing/Marking as per SIT & Indian Standard', yesNo(selfCompliance.storagePackingCompliance), NC);
  lv1(ws, r++, '7. Change in Test Equipment Calibration Status *', selfCompliance.testEquipmentCalibrationChange === 'yes' ? 'Yes' : selfCompliance.testEquipmentCalibrationChange === 'no' ? 'No' : '', NC);
  lv1(ws, r++, 'Calibration Plan', getDoc(docs, 'selfCompliance_calibration_plan'), NC);
  lv2(ws, r++, '8. Consignee Details Regularly Updated', yesNo(selfCompliance.consigneeUpdates), 'Last Production Update', selfCompliance.lastProductionUpdateDate || '');
  lv1(ws, r++, '9. Production Details Regularly Updated', yesNo(selfCompliance.productionUpdates), NC);
  lv1(ws, r++, 'Production Details Note', selfCompliance.productionDetailsNote, NC, 28);
  spacer(ws, r++, NC, 6);

  secHeader(ws, r++, NC, 'Section D: Declaration');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'Declaration', `We declare that ${cert.firmName || '[Firm Name]'} have been manufacturing ${cert.product || '[Product]'} on a continual basis in compliance with ${cert.isNumber || '[IS No.]'}. Consignee details are kept updated and the information in this report is true and correct.`, NC, 40);
  lv1(ws, r++, 'Any other information / declaration', selfCompliance.otherDeclaration, NC, 28);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Consignee Details', 'Consignee Details', 16));
  spacer(ws, r++, 16, 4);
  const consigneeRows = (consignee.rows || []).map(row => ({
    brandName: row.brandName || '', consigneeName: row.consigneeName || '', address: row.address || '',
    country: row.country || '', state: row.state || '', district: row.district || '', city: row.city || '', pincode: row.pincode || '',
    telephone: row.telephone || '', mobile: row.mobile || '', email: row.email || '',
    quantity: row.quantity || '', year: row.year || '', month: row.month || '', latitude: row.latitude || '', longitude: row.longitude || '',
  }));
  r = drawTable(ws, r, [
    { col: 1, label: 'Brand Name', key: 'brandName' },
    { col: 2, label: "Consignee's Name", key: 'consigneeName' },
    { col: 3, label: 'Address', key: 'address' },
    { col: 4, label: 'Country', key: 'country' },
    { col: 5, label: 'State', key: 'state' },
    { col: 6, label: 'District', key: 'district' },
    { col: 7, label: 'City', key: 'city' },
    { col: 8, label: 'Pincode', key: 'pincode' },
    { col: 9, label: 'Telephone', key: 'telephone' },
    { col: 10, label: 'Mobile', key: 'mobile' },
    { col: 11, label: 'Email Id', key: 'email' },
    { col: 12, label: 'Quantity', key: 'quantity' },
    { col: 13, label: 'Year', key: 'year' },
    { col: 14, label: 'Month', key: 'month' },
    { col: 15, label: 'Latitude', key: 'latitude' },
    { col: 16, label: 'Longitude', key: 'longitude' },
  ], consigneeRows, 16);
  spacer(ws, r++, NC, 6);

  ({ ws, r } = pesoTab(ws, 'Fee Details & Payment', 'Application Fee and Contact BIS', NC));
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, 'Address', contact.address, NC);
  lv2(ws, r++, 'Branch Contact No', contact.phone || '', 'E-mail', contact.email || '');
  spacer(ws, r++, NC, 6);

  secHeader2(ws, r++, NC, 'Fee Details');
  spacer(ws, r++, NC, 4);
  infoRow(ws, r++, NC, 'Gazette Notification for Fee Concessions: https://www.manakonline.in/MANAK/static/userManual/PC/Concessions_Minimum_Marking_Fee.pdf');
  spacer(ws, r++, NC, 4);
  lv1(ws, r++, '1. Actual Marking Fee of the previous period', fee.actualMarkingFee, NC);
  lv1(ws, r++, '2. Annual Licence Fee', fee.annualLicenceFee, NC);
  lv1(ws, r++, '3. Renewal Application Fee', fee.renewalApplicationFee, NC);
  lv1(ws, r++, '4. Advance Minimum Marking Fee for the next period', fee.advanceMinMarkingFee, NC);
  lv1(ws, r++, '5. Advance Marking Fee paid (Subtraction)', fee.advanceFeePaid, NC);
  lv1(ws, r++, '6. Remaining Dues', fee.remainingDues, NC);
  lv1(ws, r++, '7. CGST (9.0%)', fee.cgst, NC);
  lv1(ws, r++, '8. SGST (9.0%)', fee.sgst, NC);
  lv1(ws, r++, '9. Total Fee', fee.totalFee, NC);
  lv1(ws, r++, 'Payment Mode *', fee.paymentMode === 'corporate' ? 'Corporate Netbanking' : fee.paymentMode === 'individual' ? 'Individual / Retail Banking' : '', NC);

  spacer(ws, r++, NC, 5);
  mergeSet(ws, r, 1, r, NC, clientInfo, { fg: 'FF555555', bg: 'FFEEF2F7', size: 8, align: 'center' });

  return wb;
}

// Field keys and upload fieldKeys must match client/src/pages/portal/peso/*.jsx
const PESO_CERT_SETS = {
  A: ['Set A — IECEx', [['certificates_iecex_coc', 'IECEx Certificate of Conformity'], ['certificates_iecex_test_report', 'IECEx Test Report'], ['certificates_iecex_drawing', 'Certified Drawing']]],
  B: ['Set B — EU', [['certificates_eu_type_exam', 'EU Type Examination Certificate (incl. schedules & supplements)'], ['certificates_eu_test_report', 'ATEX Test Report'], ['certificates_eu_drawing', 'Certified Drawing'], ['certificates_eu_pqan', 'Production Quality Assurance / Assessment Notification (QAN)'], ['certificates_eu_doc', 'EU Declaration of Conformity (DoC)']]],
  C: ['Set C — CCE-recognised Indian lab', [['certificates_lab_certificate', 'Test Certificate'], ['certificates_lab_test_report', 'Test Report'], ['certificates_lab_drawing', 'Certified Drawing']]],
};

// Applicant and address rows, the same on every PESO category. Returns the next free row.
function pesoPartyRows(ws, r, app) {
  lv2(ws, r++, 'Applicant Name *', app.applicantPerson || '', 'Name in which License is required *', app.applicantName || '');
  lv2(ws, r++, 'Plot / Survey / Door No *', [app.partyPlotType, app.partyPlotNo].filter(Boolean).join(' '), 'Address Line 1 *', app.partyAddress || '');
  lv2(ws, r++, 'State *', app.partyState || '', 'District *', app.partyDistrict || '');
  lv2(ws, r++, 'Taluka / Tahsil', app.partyTaluka || '', 'City', app.partyCity || '');
  lv2(ws, r++, 'Village / Town', app.partyVillage || '', 'Pin code *', app.partyPincode || '');
  lv2(ws, r++, 'Mobile *', app.partyMobile || '', 'Email *', app.partyEmail || '');
  lv2(ws, r++, 'Phone', app.partyPhone || '', 'Fax', app.partyFax || '');
  lv1(ws, r++, 'PESO Office Name', app.partyOffice || '');
  return r;
}

// Schedule V fees [Indian, foreign]; keep in step with FEES in client/src/pages/portal/peso/gas/gas.js
const PESO_GAS_FEES = {
  'New manufacturing unit': [10000, 650000],
  'New design': [2000, 65000],
  'Change in approved design': [1000, 13000],
  Revalidation: [2000, 32500],
};

// Keep in step with CYLINDER_FIELDS in client/src/pages/portal/peso/gas/gas.js. [label, key] pairs, two per row
const PESO_CYLINDER_ROWS = [
  ['Cylinder Type *', 'cylinderType', 'Subcategory *', 'subcategory'],
  ['Gas *', 'gas', 'Material Specification *', 'material'],
  ['Cylinder Specification *', 'standard', 'Valve Specification *', 'valveSpec'],
  ['Drawing No *', 'drawingNo', 'Drawing Date *', 'drawingDate'],
  ['Internal Diameter (mm) *', 'internalDia', 'Length (mm) *', 'length'],
  ['Water Capacity (litre) *', 'waterCapacity', 'Filling Ratio *', 'fillingRatio'],
  ['Design Pressure (MPa) *', 'designPressure', 'Test Pressure (MPa) *', 'testPressure'],
  ['Filling Pressure *', 'fillingPressure', 'Yield / Tensile Ratio', 'yieldRatio'],
  ['Min Calculated Thickness (mm) *', 'minThickness', 'Nominal Thickness (mm)', 'nominalThickness'],
];
const PESO_CYLINDER_RANGES = [['Yield Strength (MPa) *', 'yield', 'Tensile Strength (MPa) *', 'tensile'], ['Quenching (°C)', 'quench', 'Tempering (°C)', 'temper']];

// Each form tab gets its own sheet, headed like the first one (title bar and client line); nc = columns the bars span
function pesoTab(ws, name, section, nc = 4, title) {
  const first = ws.workbook.worksheets[0];
  const next = ws.workbook.addWorksheet(name);
  next.columns = ws.columns.map(c => ({ width: c.width }));
  let r = 1;
  spacer(next, r++, nc, 8);
  titleRow(next, r++, nc, title || first.getCell(2, 1).value);
  noteRow(next, r++, nc, String(first.getCell(3, 1).value).trim());
  spacer(next, r++, nc, 6);
  secHeader(next, r++, nc, section);
  return { ws: next, r };
}

// PESO "Document Checklist" sheet, first like the form's first tab. Rows are the ones the client's checklist tab showed
// (saved as formData.checklistRows); Remark has the same Yes / No / Not applicable dropdown, filled with the client's answers.
function pesoChecklist(wb, fd) {
  const groups = fd.checklistRows;
  if (!Array.isArray(groups) || !groups.length) return wb;
  const first = wb.worksheets[0];
  const ws = wb.addWorksheet('Document Checklist');
  ws.orderNo = -1;
  ws.columns = [{ width: 7 }, { width: 80 }, { width: 8 }, { width: 18 }];
  let r = 1;
  spacer(ws, r++, 4, 8);
  titleRow(ws, r++, 4, first.getCell(2, 1).value);
  noteRow(ws, r++, 4, String(first.getCell(3, 1).value).trim());
  noteRow(ws, r++, 4, 'M = Mandatory   |   C = Conditional   |   S = Supporting.   Remark: pick Yes (ready), No (not ready yet) or Not applicable.');
  spacer(ws, r++, 4, 6);
  const remarks = fd.checklist || {};
  groups.forEach(([title, rows], g) => {
    const letter = String.fromCharCode(65 + g);
    secHeader(ws, r++, 4, `${letter}. ${String(title).toUpperCase()}`);
    ['No.', 'Document', 'Type', 'Remark'].forEach((h, c) => setCell(ws, r, c + 1, h, { bold: true, fg: 'FF1A3C5E', bg: 'FFDCE9F5', align: 'center', size: 10 }));
    ws.getRow(r++).height = 18;
    rows.forEach(([label, code], i) => {
      ws.getRow(r).height = Math.max(20, 15 * Math.ceil(String(label).length / 85) + 4);
      setCell(ws, r, 1, `${letter}${i + 1}`, { align: 'center', size: 10 });
      setCell(ws, r, 2, label, { align: 'left', size: 10, wrap: true });
      setCell(ws, r, 3, code || '', { align: 'center', size: 10, bold: true });
      setCell(ws, r, 4, remarks[label] || '', { align: 'center', size: 10 });
      ws.getCell(r, 4).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Yes,No,Not applicable"'],
        showErrorMessage: true, errorTitle: 'Remark', error: 'Pick Yes, No or Not applicable' };
      r++;
    });
    spacer(ws, r++, 4, 6);
  });
  return wb;
}

// Everything after Step 2 for the Gas Cylinders categories (valves, regulators and cylinders)
function pesoGasSections(ws, r, fd, docs) {
  const app = fd.application || {};
  const mfg = fd.manufacturing || {};
  const design = fd.design || {};
  const site = fd.sitedocs || {};
  const foreign = fd.foreign || {};
  const reval = fd.revalidation || {};
  const isForeign = app.origin === 'imported';
  const isReval = app.gasType === 'Revalidation';
  const isCylinder = app.category === 'gas_cylinder_units';
  const product = isCylinder ? 'Cylinder' : app.gasProduct;
  const fullDetails = !isReval || ((product === 'Regulator' || (isCylinder && !isForeign)) && app.approvalIssued === 'Manually, on paper');
  // Blank template: show the rows of every answer
  const T = !!docs?.template;
  const doc = (label, key) => lv1(ws, r++, label, getDoc(docs, key));
  // Excel does not grow merged rows to fit, so size long answers here
  const long = (label, value) => lv1(ws, r++, label, value || '', 4, Math.min(400, Math.max(28, 14 * String(value || '').split('\n').reduce((n, line) => n + Math.ceil(line.length / 95 || 1), 0))));

  ({ ws, r } = pesoTab(ws, 'Application Form', 'Application & Product'));
  lv2(ws, r++, 'PESO Rules', 'Gas Cylinders Rules 2016', 'PESO Purpose', { Valve: 'Approval for Fabrication of Valve', Regulator: 'Application for Approval of Regulator', Cylinder: 'Manufacture of Cylinders' }[product] || '');
  if (T && !isCylinder) {
    lv2(ws, r++, 'PESO Form No', 'FORM FV (valve) / FORM REG (regulator)', 'Existing approval issued', '');
    lv1(ws, r++, 'Connects directly to cylinder *', '');
  } else {
    if (isCylinder || product === 'Regulator') lv2(ws, r++, 'PESO Form No', isCylinder ? 'FORM FPS' : 'FORM REG', 'Existing approval issued', isReval ? app.approvalIssued || '' : '');
    if (product === 'Valve') lv2(ws, r++, 'PESO Form No', 'FORM FV', 'Connects directly to cylinder *', app.directValve || '');
  }
  lv2(ws, r++, 'Product *', product || '', 'Application Type *', app.gasType || '');
  if (T || (app.gasType && app.gasType !== 'New manufacturing unit')) {
    lv2(ws, r++, 'Previous Approval No *', app.previousApprovalNo || '', 'Previous Approval Date', app.previousApprovalDate || '');
    doc('Previous Approval *', 'application_previous_approval');
  }
  if (T || app.gasType === 'Change in approved design') long('Change Details *', app.changeDetails);
  r = pesoPartyRows(ws, r, app);
  lv2(ws, r++, 'Nearest Police Station *', app.nearestPolice || '', 'Nearest Railway Station *', app.nearestRailway || '');
  lv1(ws, r++, 'Nearest Port', app.nearestPort || '');
  lv2(ws, r++, 'Manufacturer *', app.manufacturerName || '', 'Manufacturer Type *', isForeign ? 'Foreign' : app.origin === 'indian' ? 'Indian' : '');
  long('Manufacturing Address *', app.factoryAddress);
  lv2(ws, r++, 'Manufacturer Country *', app.manufacturerCountry || '', 'Manufacturer Email / Phone', [app.manufacturerEmail, app.manufacturerPhone].filter(Boolean).join(' / '));
  lv2(ws, r++, 'Authorised Person *', app.signatoryName || '', 'Designation *', app.signatoryDesignation || '');
  if (fullDetails) {
    doc('Covering Letter to CCE *', 'application_covering_letter');
    doc('Signed Schedule III *', 'application_signed_form');
  }
  spacer(ws, r++, 4, 6);

  if (T || isReval) {
    ({ ws, r } = pesoTab(ws, 'Renewal of Approval', 'Revalidation (Rule 55)'));
    lv2(ws, r++, 'Approval Expiry Date *', reval.expiry || '', 'Extension Required (years) *', reval.years || '');
    doc('Revalidation Request *', 'revalidation_request');
    doc('Manufacturing Report / Testing Records *', 'revalidation_production');
    doc('ISO Certificate *', 'revalidation_iso');
    doc('Undertaking of No Change *', 'revalidation_undertaking');
    spacer(ws, r++, 4, 6);
  }
  if (fullDetails) {
    ({ ws, r } = pesoTab(ws, 'Factory & Staff', 'Manufacturing (Schedule III)'));
    lv2(ws, r++, 'Manufactured before? *', mfg.madeBefore || '', 'Manufacturing since', mfg.madeBefore === 'Yes' ? mfg.madeSince || '' : '');
    if (T || mfg.madeBefore === 'Yes') {
      long('Made for whom, approx. numbers *', mfg.madeFor);
      long('Products manufactured *', mfg.madeDetails);
    }
    if (isCylinder) (mfg.people || []).filter(p => p.name).forEach((p, n) => long(`Staff ${n + 1}: ${p.name}`,
      [p.designation, p.engagedIn, !isForeign && p.dob && `Born ${p.dob}`, !isForeign && p.gender, [p.qualification, p.extraQualification].filter(Boolean).join(', '), p.experience && `${p.experience} years`, p.experienceDetails].filter(Boolean).join(' | ')));
    [['Specifications / codes *', 'codes'], ['Organisation & manufacturing staff *', 'organisation'], ['Inspection staff *', 'inspectionStaff'],
      ['Manufacturing process *', 'process'], ['Quality control checks *', 'qualityChecks'], ['Chemical & mechanical test equipment *', 'testEquipment'],
      ['Templates / gauges *', 'gauges'], ['Test equipment accuracy checks *', 'calibration'], ['Non-destructive testing equipment *', 'ndt'],
      ['Machinery *', 'machinery'], ['Inspecting authority *', 'inspectingAuthority'], ['Codes & literature available *', 'literature'],
    ].filter(([, key]) => !isCylinder || !['organisation', 'inspectionStaff'].includes(key)).forEach(([label, key]) => long(label, mfg[key]));
    doc('Manufacturing Details (separate file)', 'manufacturing_details');
    doc('Proforma of Test Records *', 'manufacturing_test_proforma');
    doc('Proforma of Inspection Certificate *', 'manufacturing_certificate_proforma');
    const iso = !T && isCylinder && !isForeign ? 'Yes' : mfg.isoCertified;
    lv2(ws, r++, 'ISO Certified *', iso || '', 'ISO Certificate', T || iso === 'Yes' ? getDoc(docs, 'manufacturing_iso') : '');
    spacer(ws, r++, 4, 6);

    ({ ws, r } = pesoTab(ws, 'Product Design & Drawings', 'Design'));
    if (isCylinder) {
      const range = (c, key) => [c[`${key}Min`], c[`${key}Max`]].filter(Boolean).join(' to ');
      (design.cylinders || []).filter(c => Object.values(c).some(Boolean)).forEach((c, n) => {
        lv1(ws, r++, `Design ${n + 1}`, c.drawingNo || '');
        PESO_CYLINDER_ROWS.forEach(([l1, k1, l2, k2]) => lv2(ws, r++, l1, c[k1] || '', l2, c[k2] || ''));
        PESO_CYLINDER_RANGES.forEach(([l1, k1, l2, k2]) => lv2(ws, r++, l1, range(c, k1), l2, range(c, k2)));
        lv2(ws, r++, 'Hardness (BHN)', range(c, 'hardness'), 'Colour: body * / shoulder / band', [c.colourBody, c.colourShoulder, c.colourBand].map(x => x || '—').join(' / '));
        long('User Industry *', c.userIndustry);
      });
      const bis = design.inspection === 'BIS marking scheme';
      lv1(ws, r++, 'Inspection *', design.inspection || '');
      if (T || bis) lv2(ws, r++, 'BIS License No *', design.bisLicenceNo || '', 'BIS Name *', design.bisName || '');
      if (T || !bis) lv1(ws, r++, 'Third-Party Agency *', design.agency || '');
      doc('Logo of User Industry (optional)', 'design_user_logo');
      doc('Cylinder Logo (optional)', 'design_cylinder_logo');
    } else (design.items || []).filter(i => i.model).forEach((i, n) => long(`Design ${n + 1}: ${i.model}`,
      [i.standard, i.gas && `Gas: ${i.gas}`, i.inlet && `Inlet: ${i.inlet}`, i.outlet && `Outlet: ${i.outlet}`, i.pressure && `Pressure: ${i.pressure}`,
        i.testPressure && `Test pressure: ${i.testPressure}`,
        ...(product === 'Regulator' ? [i.diaphragm && `Diaphragm: ${i.diaphragm}`, i.valvePad && `Valve pad: ${i.valvePad}`] : []),
        ...(product === 'Valve' ? [i.reliefPressure && `Relief device set pressure: ${i.reliefPressure}`, i.reliefTemperature && `Thermal relief set temperature: ${i.reliefTemperature}`] : []),
        i.material && `Material: ${i.material}`,
        i.drawingNo && `Drawing ${i.drawingNo}${i.revisionNo ? ` rev ${i.revisionNo}` : ''}${i.drawingDate ? ` (${i.drawingDate})` : ''}`].filter(Boolean).join(' | ')));
    if (!isCylinder) lv1(ws, r++, 'Endorsing Agency *', design.agency || '');
    doc('Design Drawings *', 'design_drawings');
    doc('Design Calculations *', 'design_calculations');
    doc('Test & Inspection Certificate (if issued)', 'design_test_certificate');
    spacer(ws, r++, 4, 6);

    ({ ws, r } = pesoTab(ws, 'Site & Company Documents', 'Site & Company Documents'));
    lv2(ws, r++, 'Business Type *', site.firmType || '', 'Occupier Name *', site.occupierName || '');
    doc('Site Plan *', 'sitedocs_site_plan');
    doc('Layout Plan *', 'sitedocs_layout_plan');
    doc('Land Documents *', 'sitedocs_land');
    doc('Undertaking of Possession *', 'sitedocs_possession');
    doc('Nomination of Occupier *', 'sitedocs_occupier');
    doc('Incorporation / Partnership Deed / Other *', 'sitedocs_constitution');
    if ((T && !isCylinder) || (product === 'Regulator' && !isForeign)) {
      doc('PAN Card *', 'sitedocs_pan');
      doc('GST Registration *', 'sitedocs_gst');
    }
    spacer(ws, r++, 4, 6);

    if (T || isForeign) {
      ({ ws, r } = pesoTab(ws, 'Foreign Manufacturer', 'Foreign Manufacturer'));
      lv1(ws, r++, 'Indian Importer *', foreign.importerName || '');
      long('Importer Address *', foreign.importerAddress);
      lv2(ws, r++, 'Importer Email *', foreign.importerEmail || '', 'Importer Phone *', foreign.importerPhone || '');
      lv1(ws, r++, 'Years of Experience *', foreign.yearsExperience || '');
      doc('Agreement with Importer *', 'foreign_agreement');
      doc('Track Record *', 'foreign_track_record');
      doc('Product Liability Insurance *', 'foreign_liability');
      doc('Facility Photographs *', 'foreign_photos');
      doc('Supplies in Last 10 Years *', 'foreign_supply_record');
      spacer(ws, r++, 4, 6);
    }
  }

  ({ ws, r } = pesoTab(ws, 'Fee & Final Submission', 'Fee'));
  const rate = app.origin ? (PESO_GAS_FEES[app.gasType] || [])[isForeign ? 1 : 0] : 0;
  // Regulators: new unit fee plus the new-design fee per drawing; keep in step with gasFee in gas.js
  const drawings = product === 'Regulator' && !isForeign && app.gasType === 'New manufacturing unit' ? Math.max(1, (design.items || []).filter(i => Object.values(i).some(Boolean)).length) : 0;
  const fee = (rate || 0) * (isReval ? Number(reval.years) || 0 : 1) + (rate ? drawings * PESO_GAS_FEES['New design'][0] : 0);
  lv1(ws, r++, 'Estimated Fee (confirm before paying)', fee ? `₹${fee.toLocaleString('en-IN')}` : '');
  long('Remarks', fd.gasfee?.remarks);
}

const wholeNumber = (n) => (/^[1-9]\d*$/.test(String(n ?? '').trim()) ? Number(n) : 0);

// Schedule V import licence fee; keep in step with importFee in client/src/pages/portal/peso/gasimport/gasImport.js
function pesoImportFee(app, qty) {
  if (!app.importProduct || !app.importType) return 0;
  const cylinder = /cylinders$/.test(app.importProduct);
  const fee = !cylinder ? 1000 : !qty ? 0 : qty <= 100 ? 2000 : 4000 + 4000 * Math.ceil(Math.max(0, qty - 500) / 500);
  if (app.importType !== 'amendment') return fee;
  const paid = wholeNumber(app.feePaid);
  return fee && paid ? 1000 + Math.max(0, fee - paid) : 0;
}

// Everything after Step 2 for the gas cylinder import licence (applied for in Form B, granted in Form D)
function pesoImportSections(ws, r, fd, docs) {
  const app = fd.application || {};
  const goods = fd.importgoods || {};
  const store = fd.importstore || {};
  const filled = app.importProduct === 'Filled gas cylinders';
  const cylinder = /cylinders$/.test(app.importProduct || '');
  const T = !!docs?.template; // blank template: show the rows of every answer
  const doc = (label, key) => lv1(ws, r++, label, getDoc(docs, key));
  // Excel does not grow merged rows to fit, so size long answers here
  const long = (label, value) => lv1(ws, r++, label, value || '', 4, Math.min(400, Math.max(28, 14 * String(value || '').split('\n').reduce((n, line) => n + Math.ceil(line.length / 95 || 1), 0))));

  ({ ws, r } = pesoTab(ws, 'Application Form', 'Application (Form B)'));
  lv2(ws, r++, 'PESO Rules', 'Gas Cylinders Rules 2016', 'PESO Purpose', 'Licence to Import Gas Cylinders, Valves and LPG regulators by Sea');
  lv2(ws, r++, 'Goods *', app.importProduct || '', 'Application Type *', { new: 'New licence', amendment: 'Amendment' }[app.importType] || '');
  if (T || app.importType === 'amendment') {
    lv2(ws, r++, 'Existing Licence No *', app.existingLicenceNo || '', 'Fee Paid for Existing Licence *', app.feePaid ? `₹${app.feePaid}` : '');
    long('Change Details *', app.changeDetails);
    doc('Existing Form D Licence *', 'application_existing_licence');
  }
  lv2(ws, r++, 'Import By *', app.transport || '', 'Port of Import *', app.importPort || '');
  lv1(ws, r++, 'Country of Origin *', app.originCountry || '');
  long('Reason for Import *', app.importReason);
  r = pesoPartyRows(ws, r, app);
  lv2(ws, r++, 'Nearest Police Station *', app.nearestPolice || '', 'Nearest Railway Station *', app.nearestRailway || '');
  lv1(ws, r++, 'Nearest Port', app.nearestPort || '');
  lv2(ws, r++, "Applicant's Age *", app.applicantAge || '', "Applicant's Calling *", app.applicantCalling || '');
  doc('Covering Letter *', 'application_covering_letter');
  doc('Signed Form B *', 'application_signed_form');
  if (T || ['Air', 'Land'].includes(app.transport)) doc('Air / Land Import Permission', 'application_transport_permission');
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Goods to Import', 'Goods to Import'));
  lv2(ws, r++, 'Manufactured By *', goods.manufacturerName || '', 'Manufacturer Country *', goods.manufacturerCountry || '');
  long('Manufacturer Address *', goods.manufacturerAddress);
  lv2(ws, r++, filled ? 'PESO Approval No' : 'PESO Approval No *', goods.approvalNo || '', 'Approval Valid Until', goods.approvalExpiry || '');
  if (!filled) lv1(ws, r++, "Manufacturer's Indian distributor? *", goods.isDistributor || '');
  const items = (goods.items || []).filter(i => Object.values(i).some(Boolean));
  items.forEach((i, n) => long(`Item ${n + 1}`, [
    ['Quantity', i.quantity], ['Model', !cylinder && i.model], ['Specification', i.spec], ['Inspected by', i.inspectedBy],
    ['Valve', cylinder && i.valveSpec], ['Gas', filled && i.gas], ['Filling pressure at 15°C', filled && i.pressure], ['Filling ratio', filled && i.ratio],
    ['Last hydraulic test', cylinder && i.testDate], ['Serial nos', i.serials],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' | ')));
  const qty = items.reduce((n, i) => n + wholeNumber(i.quantity), 0);
  lv1(ws, r++, 'Total Quantity', qty || '');
  doc('Test & Inspection Certificates *', 'importgoods_test_certificates');
  if (T || filled) {
    doc("Filler's Certificate *", 'importgoods_filler_certificate');
    doc('MSDS *', 'importgoods_msds');
    doc('Agreement to Return Cylinders *', 'importgoods_return_agreement');
  }
  if (T || !filled) doc('Product Liability Insurance *', 'importgoods_pli');
  doc('Manufacturer PESO Approval Letter', 'importgoods_manufacturer_approval');
  doc('Agreement / MOU with Manufacturer', 'importgoods_distributor_agreement');
  doc('DGFT Import Licence', 'importgoods_dgft');
  doc('Ozone-Depleting Gas NOC', 'importgoods_ods_noc');
  doc('Returns under Earlier Licences', 'importgoods_past_returns');
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Storage & Safety', 'Storage & Safety'));
  long('Proposed to be Stored At *', store.storageAddress);
  if (T || filled) {
    lv1(ws, r++, 'Has Storage Licence? *', store.hasLicence || '');
    if (T || store.hasLicence === 'Yes') {
      lv2(ws, r++, 'Storage Licence No *', store.licenceNo || '', 'Licence Date *', store.licenceDate || '');
      lv2(ws, r++, 'Valid Until *', store.licenceExpiry || '', 'Capacity *', store.licenceCapacity || '');
      doc('Storage Licence *', 'importstore_licence');
    }
  }
  const star = cylinder ? ' *' : '';
  doc(`Infrastructure & Handling Equipment${star}`, 'importstore_infrastructure');
  doc(`Emergency Action Plan${star}`, 'importstore_emergency_plan');
  doc(`Technical Manpower${star}`, 'importstore_manpower');
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Fee & Final Submission', 'Fee'));
  const fee = pesoImportFee(app, qty);
  lv1(ws, r++, 'Estimated Fee (confirm before paying)', fee ? `₹${fee.toLocaleString('en-IN')}` : '');
  long('Remarks', fd.importfee?.remarks);
}

// SMPV(U) Rules storage licence; keep in step with client/src/pages/portal/peso/smpv/smpv.js
const SMPV_PURPOSES = {
  end_use: ['Storage of compressed gas for own use', 'LS-1A'],
  cylinder_filling: ['Storage of compressed gas for filling gas cylinders', 'LS-1A'],
  generation: ['Generation of compressed gas and filling in tankers, cylinders or own use', 'LS-1A'],
  lpg_bottling: ['Storage of LPG for filling cylinders (LPG bottling plant)', 'LS-1A'],
  auto_lpg: ['Storage and dispensing of Auto LPG (Auto LPG station)', 'LS-1B'],
  lng: ['Storage of LNG for dispensing as LNG / LCNG automotive fuel', 'LS-1C'],
};
const SMPV_TYPES = {
  prior: 'Prior approval of plans', grant: 'Grant of licence', renewal: 'Renewal of licence',
  prior_amendment: 'Prior approval for changes to licensed premises', amendment: 'Amendment of licence', transfer: 'Transfer of licence',
};
const smpvNumber = (v) => (/^\d+(\.\d+)?$/.test(String(v ?? '').trim()) ? Number(v) : 0);
// Schedule I and rule 55(7)
function smpvFee(fd, now = new Date()) {
  const t = fd.application?.smpvType;
  if (t === 'prior' || t === 'prior_amendment') return 2000;
  if (t === 'amendment' || t === 'transfer') return 1000;
  const litres = (fd.smpvstore?.vessels || []).filter(v => v.status !== 'To be removed').reduce((n, v) => n + smpvNumber(v.capacity), 0);
  const yearFee = !litres ? 0 : litres <= 5000 ? 5000 : Math.min(50000, 5000 + 2500 * Math.ceil((litres - 5000) / 1000));
  const years = /^[1-5]$/.test(String(fd.smpvfee?.years || '')) ? Number(fd.smpvfee.years) : 0;
  if (!yearFee || !years) return 0;
  if (t === 'grant') return yearFee * years;
  if (t !== 'renewal') return 0;
  const expiry = fd.application?.licenceExpiry;
  if (!expiry) return yearFee * years;
  const end = new Date(`${expiry}T23:59:59`);
  let quarters = 0;
  for (const step = new Date(end); step < now; step.setMonth(step.getMonth() + 3)) quarters++;
  const yearLater = new Date(end);
  yearLater.setFullYear(yearLater.getFullYear() + 1);
  if (now > yearLater) return 0;
  if (!quarters) return yearFee * years;
  return quarters === 1 ? yearFee * (years + 1) : yearFee * years + yearFee * quarters;
}

// Every SMPV document for the blank template (which ones apply depends on answers); keys as DOC_RULES/COMPANY in client smpv.js
const SMPV_TEMPLATE_DOCS = [
  ['Certificate of Incorporation (company)', 'smpvdocs_incorporation'], ['Registered Partnership Deed (partnership firm)', 'smpvdocs_partnership'],
  ['GST Certificate (partnership / proprietorship)', 'smpvdocs_gst'], ['PAN Card (proprietorship / individual)', 'smpvdocs_pan'],
  ['Society Registration Certificate (society)', 'smpvdocs_society'], ['Lease Deed / Land Allotment Letter', 'smpvdocs_land'],
  ['Layout Drawing to Scale', 'smpvdocs_layout'], ['Site Plan (100 m; 500 m for a major installation)', 'smpvdocs_site_plan'],
  ['Piping & Instrumentation Diagram', 'smpvdocs_pid'], ['HAZOP Study & Risk Analysis (major installation)', 'smpvdocs_hazop'],
  ['District Authority NOC (flammable / toxic / corrosive gases)', 'smpvdocs_noc'], ['Safety Relief Valve Test Certificate', 'smpvdocs_srv'],
  ['Certificate of Control / Hydro Test Certificate of Every Vessel', 'smpvdocs_coc'], ['Certificate of Safety of the Premises', 'smpvdocs_safety'],
  ['PESO Fabrication Drawing Approval of Every Vessel', 'smpvdocs_fab_approval'], ['Signed Fabrication Drawing', 'smpvdocs_fab_drawing'],
  ['Undertaking: Premises Meet the SMPV(U) Rules', 'smpvdocs_undertaking'], ['Auto LPG / LNG Supplier Agreement (dispensing station)', 'smpvdocs_supply'],
  ['Marketing Rights (dispensing station)', 'smpvdocs_marketing'], ['Credit Rating Certificate (Auto LPG)', 'smpvdocs_rating'],
];
function pesoSmpvSections(ws, r, fd, docs) {
  const app = fd.application || {};
  const store = fd.smpvstore || {};
  const fee = fd.smpvfee || {};
  const t = app.smpvType;
  const [purpose, form] = SMPV_PURPOSES[app.smpvPurpose] || ['', ''];
  const T = !!docs?.template; // blank template: show the rows of every answer
  const doc = (label, key) => lv1(ws, r++, label, getDoc(docs, key));
  const long = (label, value) => lv1(ws, r++, label, value || '', 4, Math.min(400, Math.max(28, 14 * String(value || '').split('\n').reduce((n, line) => n + Math.ceil(line.length / 95 || 1), 0))));

  ({ ws, r } = pesoTab(ws, 'Application Form', 'Application (Form AS-1)'));
  lv2(ws, r++, 'PESO Rules', 'SMPV (U) Rules 2016', 'Licence Form', form);
  lv1(ws, r++, 'Purpose *', purpose);
  lv2(ws, r++, 'Application Type *', SMPV_TYPES[t] || '', 'Status of Applicant *', app.smpvStatus || '');
  if (T || t === 'grant') {
    lv2(ws, r++, 'Prior Approval No *', app.priorApprovalNo || '', 'Prior Approval Date *', app.priorApprovalDate || '');
    doc('Prior Approval Letter & Approved Plans *', 'application_prior_approval');
  }
  if (T || (t && !['prior', 'grant'].includes(t))) {
    lv2(ws, r++, 'Licence No *', app.licenceNo || '', 'Licence Valid Until *', app.licenceExpiry || '');
    doc('Original Licence & Approved Plans *', 'application_licence');
  }
  if (T || t === 'transfer') {
    lv1(ws, r++, 'Present Licensee *', app.transferFrom || '');
    doc('Consent Letter of Present Licensee *', 'application_consent');
  }
  if (T || t === 'prior_amendment' || t === 'amendment') long('Changes to the Premises *', app.changeDetails);
  r = pesoPartyRows(ws, r, app);
  lv2(ws, r++, 'Premises: Plot / Survey / Khasra / Gat *', app.premisesPlot || '', 'Premises: Town / Village *', app.premisesVillage || '');
  lv2(ws, r++, 'Premises: Tahsil / Taluka *', app.premisesTaluka || '', 'Premises: Police Station *', app.premisesPolice || '');
  lv2(ws, r++, 'Premises: District *', app.premisesDistrict || '', 'Premises: State *', app.premisesState || '');
  lv1(ws, r++, 'Premises: PIN Code *', app.premisesPincode || '');
  lv2(ws, r++, 'Applicant Designation *', app.signatoryDesignation || '', 'Petroleum Already Stored', app.petroleumStored || '');
  long('Other Licences for the Premises', app.otherLicences);
  doc('Covering Letter *', 'application_covering_letter');
  doc('Signed Form AS-1 *', 'application_signed_form');
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Gases & Storage Tanks', 'Gases & Vessels'));
  const filled = (list) => (list || []).filter(i => Object.values(i).some(Boolean));
  filled(store.gases).forEach((g, n) => lv1(ws, r++, `Gas ${n + 1}: ${g.gas || ''}`,
    [g.nature, g.quantity && `${g.quantity} MT${t === 'prior' || t === 'grant' ? ' to be stored' : ' after this application'}`, g.existing && `${g.existing} MT stored now`].filter(Boolean).join(' | ')));
  const vessels = filled(store.vessels);
  vessels.forEach((v, n) => lv1(ws, r++, `Vessel ${n + 1}: ${v.vesselNo || ''}`,
    [v.status, v.gas, v.capacity && `${v.capacity} litres`, v.installation, v.designCode, v.designPressure && `${v.designPressure} kg/cm²`, v.fabricator].filter(Boolean).join(' | ')));
  const litres = vessels.filter(v => v.status !== 'To be removed').reduce((n, v) => n + smpvNumber(v.capacity), 0);
  lv1(ws, r++, 'Total Water Capacity', litres ? `${litres.toLocaleString('en-IN')} litres` : '');
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Documents & Drawings', 'Documents & Drawings'));
  const prefix = 'smpvdocs_';
  if (T) SMPV_TEMPLATE_DOCS.forEach(([label, key]) => doc(label, key));
  else docs.filter(d => d.fieldKey.startsWith(prefix) && !d.fieldKey.includes('__')).forEach(d => lv1(ws, r++, d.fieldLabel, getDoc(docs, d.fieldKey)));
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Fee & Final Submission', 'Fee'));
  if (T || t === 'grant' || t === 'renewal') lv1(ws, r++, 'Licence Period (years) *', fee.years || '');
  const amount = smpvFee(fd);
  lv1(ws, r++, 'Estimated Fee (confirm before paying)', amount ? `₹${amount.toLocaleString('en-IN')}` : '');
  long('Remarks', fee.remarks);
}

async function generateExcelPESO(submission) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absolute Veritas Portal';
  wb.created = new Date();
  const fd = submission.formData || {};
  const docs = submission.documents || [];
  const app = fd.application || {};
  const cert = fd.certificates || {};
  const agent = fd.agent || {};
  const tech = fd.technical || {};
  const imported = app.origin !== 'indian';
  // Blank template (admin "Excel Templates"): also show the rows that normally depend on an answer
  const T = !!submission.template;

  let ws = wb.addWorksheet('PESO Account Creation');
  ws.columns = [{ width: 40 }, { width: 40 }, { width: 32 }, { width: 40 }];
  let r = 1;
  spacer(ws, r++, 4, 8);
  const isCylinder = app.category === 'gas_cylinder_units';
  const isGas = app.category === 'gas_cylinders' || isCylinder;
  const isImport = app.category === 'gas_import';
  const isSmpv = app.category === 'smpv';
  titleRow(ws, r++, 4, isSmpv ? 'PESO LICENCE — STORAGE OF GAS IN PRESSURE VESSELS (SMPV)' : isCylinder ? 'PESO CERTIFICATION — MANUFACTURE OF GAS CYLINDERS' : isGas ? 'PESO CERTIFICATION — GAS CYLINDER VALVES & REGULATORS' : isImport ? 'PESO CERTIFICATION — GAS CYLINDER IMPORT LICENCE' : 'PESO CERTIFICATION — EX ELECTRICAL EQUIPMENT');
  noteRow(ws, r++, 4, `Client: ${submission.user?.username || '—'}   |   Status: ${submission.status}   |   Last Updated: ${new Date(submission.updatedAt).toLocaleDateString('en-IN')}`);
  spacer(ws, r++, 4, 6);

  const reg = fd.registration || {};
  const REG_RULES = { petroleum: 'Petroleum Rules 2002', gas_cylinders: 'Gas Cylinders Rules 2016', smpv: 'SMPV (U) Rules 2016', petroleum_gc_smpv: 'Petroleum / Gas Cylinders / SMPV (U)', calcium_carbide: 'Calcium Carbide Rule 1987' };
  secHeader(ws, r++, 4, 'Step 1 — PESO User ID');
  if (T || reg.hasPesoId === 'yes') {
    lv1(ws, r++, 'Existing PESO User ID *', reg.pesoUserId || '');
    lv1(ws, r++, 'Previous PESO Certificate *', getDoc(docs, 'registration_previous_certificate'));
  }
  if (T || reg.hasPesoId === 'no') {
    lv2(ws, r++, 'Select', 'New Licensee', 'Applicant Type *', [reg.applicantType, reg.companyCategory].filter(Boolean).join(' — '));
    lv1(ws, r++, 'Name of Licensee (as printed / required on Licence) *', `${reg.namePrefix || 'M/s'} ${reg.licenseeName || ''}`);
    lv2(ws, r++, 'Address Correspondence Line 1 *', reg.address1 || '', 'Address Correspondence Line 2', reg.address2 || '');
    lv2(ws, r++, 'State *', reg.state || '', 'District *', reg.district || '');
    lv2(ws, r++, 'Taluka / Tahsil', reg.taluka || '', 'City', reg.city || '');
    lv2(ws, r++, 'Village / Town', reg.village || '', 'Pincode *', reg.pincode || '');
    lv2(ws, r++, 'Mobile No *', reg.mobile || '', 'Phone No', reg.phone || '');
    lv2(ws, r++, 'Email Id *', reg.email || '', 'FAX No', reg.fax || '');
    lv1(ws, r++, 'Web Site', reg.website || '');
    // Same default as tickedRules in client/src/pages/portal/peso/Registration.jsx
    const RULE_FOR_CATEGORY = { ex_electrical: 'petroleum', gas_cylinders: 'gas_cylinders', gas_import: 'gas_cylinders', gas_cylinder_units: 'gas_cylinders', smpv: 'smpv' };
    const rules = reg.rules || (RULE_FOR_CATEGORY[app.category] ? { [RULE_FOR_CATEGORY[app.category]]: true } : {});
    lv1(ws, r++, 'Application Under Rule *', Object.keys(REG_RULES).filter(k => rules[k]).map(k => REG_RULES[k]).join(', '));
    lv1(ws, r++, 'New User ID *', reg.userId || '');
  }
  if (!T && !['yes', 'no'].includes(reg.hasPesoId)) lv1(ws, r++, 'Status', 'Not filled');
  spacer(ws, r++, 4, 6);

  secHeader(ws, r++, 4, 'Step 2 — NSWS Application');
  lv2(ws, r++, 'Please select *', reg.nswsType === 'existing' ? 'Existing Licensee' : reg.nswsType === 'new' ? 'New Licensee' : '', 'PAN of the Licensee', reg.pan || '');
  if (T || reg.nswsType === 'existing') lv2(ws, r++, 'PESO DOCKEY *', reg.pesoDockey || '', 'Transaction Type *', reg.transactionType || '');
  spacer(ws, r++, 4, 6);

  if (isGas) {
    pesoGasSections(ws, r, fd, docs);
    return pesoChecklist(wb, fd);
  }
  if (isImport) {
    pesoImportSections(ws, r, fd, docs);
    return pesoChecklist(wb, fd);
  }
  if (isSmpv) {
    pesoSmpvSections(ws, r, fd, docs);
    return pesoChecklist(wb, fd);
  }

  const TYPES = { new: 'New approval', amendment: 'Change in approved design or standard', revalidation: 'Revalidation' };
  const renewal = ['amendment', 'revalidation'].includes(app.applicationType);
  ({ ws, r } = pesoTab(ws, 'Application Form', 'Application & Product'));
  const CATS = { ex_electrical: 'Petroleum Rules, 2002 — Ex electrical equipment for hazardous areas' };
  lv1(ws, r++, 'PESO Category *', CATS[app.category] || '');
  lv1(ws, r++, 'Product Type *', app.productType === 'Other' ? app.productTypeOther || 'Other' : app.productType || '');
  lv1(ws, r++, 'Application Type *', TYPES[app.applicationType] || '');
  if (T || renewal) {
    lv1(ws, r++, 'Previous PESO Approval *', getDoc(docs, 'application_previous_approval'));
    lv1(ws, r++, 'Change Details *', app.changeDetails || '', 4, 40);
  }
  if (app.category === 'ex_electrical' && (T || app.applicationType === 'new')) {
    lv2(ws, r++, 'PESO Rules', 'Petroleum Rules 2002', 'PESO Purpose', 'Approval for Flame Proof Equipment');
    lv2(ws, r++, 'PESO Form No', 'Flame Proof Equipment', 'PESO Subject', 'Prior Approval');
  }
  r = pesoPartyRows(ws, r, app);
  lv1(ws, r++, 'Manufacturer *', app.manufacturerName || '');
  lv1(ws, r++, 'Registered Address *', app.manufacturerAddress || '', 4, 28);
  lv1(ws, r++, 'Factory Address *', app.factoryAddress || '', 4, 28);
  lv2(ws, r++, 'Manufacturer Country *', app.manufacturerCountry || '', 'Origin *', app.origin === 'indian' ? 'Made in India' : app.origin === 'imported' ? 'Imported' : '');
  if (imported) lv2(ws, r++, 'Manufacturer City / Zip', [app.manufacturerCity, app.manufacturerZip].filter(Boolean).join(' '), 'Manufacturer Email / Phone', [app.manufacturerEmail, app.manufacturerPhone].filter(Boolean).join(' / '));
  lv1(ws, r++, 'Company Profile & Registration *', getDoc(docs, 'application_company_profile'));
  lv1(ws, r++, 'Product Series *', app.cameraSeries || '');
  lv1(ws, r++, 'Description & Intended Use *', app.productDescription || '', 4, 40);
  lv2(ws, r++, 'Authorised Signatory *', app.signatoryName || '', 'Designation *', app.signatoryDesignation || '');
  lv1(ws, r++, 'Signed Application Form', getDoc(docs, 'application_signed_form'));
  lv1(ws, r++, 'Covering Letter to CCE (inward no. & document index)', getDoc(docs, 'application_covering_letter'));
  spacer(ws, r++, 4, 6);

  const eq = fd.equipment || {};
  const ticked = (o) => Object.keys(o || {}).filter(k => o[k]).join(', ');
  ({ ws, r } = pesoTab(ws, 'Equipment Details', 'Equipment Details'));
  lv1(ws, r++, 'Approval Type *', { individual: 'Individual Item Approval', assembled: 'Assembled Equipment Approval' }[eq.approvalType] || '');
  lv1(ws, r++, 'Types of Safety Protection *', ticked(eq.protections));
  lv2(ws, r++, 'Zones *', ticked(eq.zones), 'Gas Group *', eq.gasGroup || '');
  lv2(ws, r++, 'Temperature Class *', eq.tempClass || '', 'EPL *', eq.epl || '');
  lv2(ws, r++, 'Ex Marking *', eq.exMarking || '', 'IP Rating *', eq.ipRating || '');
  lv1(ws, r++, 'Ambient Temperature Range *', eq.ambientRange || '');
  lv1(ws, r++, 'Applicable Standards *', eq.standards || '');
  lv1(ws, r++, 'Special Conditions (X)', eq.specialConditions || '', 4, 28);
  (eq.items || []).filter(i => i.model).forEach((i, n) => lv1(ws, r++, `Equipment ${n + 1}: ${i.model}`,
    [i.protection, i.agency, i.certNo && `Cert ${i.certNo}${i.certDate ? ` (${i.certDate})` : ''}`, i.drawingNo && `Drawing ${i.drawingNo}${i.revisionNo ? ` rev ${i.revisionNo}` : ''}${i.drawingDate ? ` (${i.drawingDate})` : ''}`].filter(Boolean).join(' | ')));
  (eq.components || []).filter(c => c.equipment).forEach((c, n) => lv1(ws, r++, `Component ${n + 1} (${c.equipment})`,
    [c.type, c.make, c.model, c.protection, c.agency, c.certNo && `Cert ${c.certNo}${c.certDate ? ` (${c.certDate})` : ''}`].filter(Boolean).join(' | ')));
  (eq.docDrawings || []).forEach((d, n) => {
    const text = [d.docType, d.title, d.number && `No. ${d.number}`, d.revisionNo && `rev ${d.revisionNo}`, d.date, getDoc(docs, `equipment_docdrawing_${n}`)].filter(Boolean).join(' | ');
    if (text) lv1(ws, r++, `Document & Drawing ${n + 1}`, text);
  });
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Test Certificates', 'Certificates'));
  const set = PESO_CERT_SETS[cert.set];
  lv1(ws, r++, 'Certificate Set *', set ? set[0] : '');
  (T ? Object.values(PESO_CERT_SETS) : set ? [set] : []).forEach(([setLabel, items]) => {
    if (T) lv1(ws, r++, setLabel, '');
    items.forEach(([key, label]) => lv1(ws, r++, `  ↳ ${label}`, getDoc(docs, key)));
  });
  lv1(ws, r++, 'Covers complete equipment & all electrical components', cert.coversWholeCamera ? 'Yes' : T ? '' : 'No');
  lv1(ws, r++, 'Component Certificates (if applicable)', getDoc(docs, 'certificates_components'));
  lv1(ws, r++, 'Assembly Evidence (if applicable)', getDoc(docs, 'certificates_assembly'));
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Indian Agent & Service Provider', 'Indian Agent / Service Provider'));
  if (!imported) lv1(ws, r++, 'Not applicable', 'Made in India');
  else {
    lv1(ws, r++, 'Agent Name *', agent.agentName || '');
    lv1(ws, r++, 'Correspondence Address *', agent.agentAddress || '', 4, 28);
    lv2(ws, r++, 'GST', agent.agentGst || '', 'PAN', agent.agentPan || '');
    lv2(ws, r++, 'Authorised Signatory *', agent.agentSignatoryName || '', 'Designation *', agent.agentSignatoryDesignation || '');
    lv1(ws, r++, 'Incorporation / Partnership / LLP / GST+PAN', getDoc(docs, 'agent_incorporation'));
    lv1(ws, r++, 'OEM Authorisation Letter to CCE', getDoc(docs, 'agent_authorisation_letter'));
    lv1(ws, r++, 'Service Agreement with Indian Distributor / Service Provider', getDoc(docs, 'agent_service_agreement'));
    lv1(ws, r++, 'Agent Company Profile', getDoc(docs, 'agent_company_profile'));
    lv1(ws, r++, 'Service Team, Training & Infrastructure', getDoc(docs, 'agent_service_team'));
  }
  spacer(ws, r++, 4, 6);

  ({ ws, r } = pesoTab(ws, 'Technical Documents & Fee', 'Technical & Fee'));
  const count = parseInt(tech.certificateCount) || 0;
  lv1(ws, r++, 'Manufacturing Technical Personnel List', getDoc(docs, 'technical_manpower'));
  lv1(ws, r++, 'Manufacturing Equipment / Machinery List', getDoc(docs, 'technical_equipment_list'));
  lv1(ws, r++, 'Quality Control & Testing Instrument List', getDoc(docs, 'technical_qc_instruments'));
  lv1(ws, r++, 'Datasheet / Catalogue', getDoc(docs, 'technical_datasheet'));
  lv1(ws, r++, 'Photos & Nameplate Artwork', getDoc(docs, 'technical_photos'));
  lv1(ws, r++, 'Installation / Operating / Maintenance Manual', getDoc(docs, 'technical_manual'));
  lv2(ws, r++, 'Certificates Applied For *', count || '', 'Scrutiny Fee (₹2,000 each)', count ? `₹${(count * 2000).toLocaleString('en-IN')}` : '');
  lv1(ws, r++, 'IECEx Quality Assessment Report (optional)', getDoc(docs, 'technical_iecex_qar'));
  lv1(ws, r++, 'ISO 9001 & Customer References (optional)', getDoc(docs, 'technical_iso9001'));
  lv1(ws, r++, 'PO / End-Use Evidence (if requested)', getDoc(docs, 'technical_end_use'));
  lv1(ws, r++, 'Portal Declarations (if requested)', getDoc(docs, 'technical_declarations'));

  return pesoChecklist(wb, fd);
}

// Last pass on every workbook: Excel does not grow rows to fit wrapped text (least of all merged cells),
// so make each row tall enough for its longest wrapped cell. Only grows rows, never shrinks them.
// ponytail: estimates text width from character counts, so very wide characters can still need a manual tweak
function fitRows(wb) {
  wb.worksheets.forEach(ws => {
    const spanTo = {}; // single-row merges: "row:col" of the first cell -> last column
    Object.values(ws._merges || {}).forEach(m => { const { top, left, bottom, right } = m.model; if (top === bottom) spanTo[`${top}:${left}`] = right; });
    ws.eachRow(row => {
      let need = 0;
      row.eachCell((cell, col) => {
        if ((cell.isMerged && cell.master !== cell) || !cell.alignment?.wrapText) return;
        const v = cell.value;
        const text = v && typeof v === 'object' ? (v.richText ? v.richText.map(t => t.text).join('') : v.text || '') : String(v ?? '');
        if (!text) return;
        let width = 0;
        for (let c = col; c <= (spanTo[`${row.number}:${col}`] || col); c++) width += ws.getColumn(c).width || 9;
        const size = cell.font?.size || 11;
        const perLine = Math.max(4, Math.floor((width - 1.5) * (10 / size) * (cell.font?.bold ? 0.9 : 1)));
        const lines = text.split('\n').reduce((n, para) => {
          let count = 1, len = 0;
          para.split(' ').forEach(word => {
            const w = word.length;
            if (len && len + 1 + w > perLine) { count++; len = 0; }
            if (w > perLine) { count += Math.floor(w / perLine); len = w % perLine; } else len += (len ? 1 : 0) + w;
          });
          return n + count;
        }, 0);
        need = Math.max(need, Math.ceil(lines * size * 1.35 + 5));
      });
      if (need > (row.height || 15)) row.height = need;
    });
  });
  return wb;
}

const fitted = (gen) => async (submission) => fitRows(await gen(submission));
module.exports = {
  generateExcel: fitted(generateExcel), generateExcelCRS: fitted(generateExcelCRS), generateExcelISI: fitted(generateExcelISI),
  generateExcelWPC: fitted(generateExcelWPC), generateExcelISIRenewal: fitted(generateExcelISIRenewal), generateExcelPESO: fitted(generateExcelPESO),
};
