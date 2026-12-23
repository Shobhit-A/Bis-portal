const express = require('express');
const bcrypt = require('bcryptjs');
const archiver = require('archiver');
const { body, validationResult } = require('express-validator');
const { adminMiddleware } = require('../middleware/authMiddleware');
const { generateExcel, generateExcelCRS, generateExcelISI, generateExcelWPC, generateExcelISIRenewal, generateExcelPESO } = require('../services/excelExport');
const { TEMPLATES, generateTemplate } = require('../services/excelTemplates');
const { getObjectStream, deleteObject } = require('../services/storage');
const { sendActivationEmail } = require('../services/emailService');
const { FORM_TYPES } = require('../constants');

const router = express.Router();
const prisma = require('../db');

router.use(adminMiddleware);

// GET /api/admin/users — list all clients
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: 'CLIENT' },
      select: {
        id: true, username: true, email: true, createdAt: true, approved: true, allowedForms: true,
        submissions: { select: { id: true, label: true, formType: true, status: true, updatedAt: true }, orderBy: { updatedAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/admin/users — create client account
router.post('/users', [
  body('username').trim().notEmpty().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('password').notEmpty().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const { username, password } = req.body;
    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) return res.status(409).json({ error: 'Username already taken' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { username, passwordHash, role: 'CLIENT' },
      select: { id: true, username: true, role: true, createdAt: true, approved: true, allowedForms: true }
    });
    res.status(201).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/users/:id/approve — approve a self-registered client
router.patch('/users/:id/approve', async (req, res) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { approved: true }
    });
    if (user.email) {
      const formsLabel = user.allowedForms?.length === FORM_TYPES.length ? 'all forms' : (user.allowedForms || []).join(', ');
      sendActivationEmail({ username: user.username, email: user.email, formsLabel }); // fire-and-forget, don't make the admin wait on Brevo
    }
    res.json({ message: 'Account approved', user: { id: user.id, username: user.username, approved: user.approved } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/users/:id/forms — grant/adjust which form types a client can access
router.patch('/users/:id/forms', [
  body('allowedForms').isArray().withMessage('allowedForms must be an array')
    .custom(arr => arr.every(f => FORM_TYPES.includes(f))).withMessage('Invalid form type in allowedForms'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { allowedForms: req.body.allowedForms },
      select: { id: true, username: true, allowedForms: true }
    });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/admin/users/:id/password — reset client password
router.patch('/users/:id/password', [
  body('password').notEmpty().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    await prisma.user.update({ where: { id: req.params.id }, data: { passwordHash } });
    res.json({ message: 'Password updated' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    const docs = await prisma.document.findMany({ where: { submission: { userId: req.params.id } }, select: { filePath: true } });
    await prisma.user.delete({ where: { id: req.params.id } });
    // Files live in R2, outside the database cascade; remove them only after the rows are gone
    for (const d of docs) await deleteObject(d.filePath);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/submissions — all submissions
router.get('/submissions', async (req, res) => {
  try {
    const submissions = await prisma.submission.findMany({
      include: {
        user: { select: { id: true, username: true } },
        documents: { select: { id: true, fieldKey: true, fieldLabel: true, fileName: true, uploadedAt: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/submissions/:id — single submission
router.get('/submissions/:id', async (req, res) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, username: true } },
        documents: true
      }
    });
    if (!submission) return res.status(404).json({ error: 'Submission not found' });
    res.json(submission);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/submissions/:id/documents/:docId — download a single document
router.get('/submissions/:id/documents/:docId', async (req, res) => {
  try {
    const doc = await prisma.document.findUnique({ where: { id: req.params.docId } });
    if (!doc || doc.submissionId !== req.params.id) return res.status(404).json({ error: 'Document not found' });
    const stream = await getObjectStream(doc.filePath);
    res.attachment(doc.fileName); // encodes any language and quotes safely
    res.setHeader('Content-Type', doc.mimeType);
    stream.on('error', (err) => { console.error('Download stream failed:', err.message); res.destroy(); });
    stream.pipe(res);
  } catch (err) {
    console.error(err);
    res.status(404).json({ error: 'File missing on storage' });
  }
});

// GET /api/admin/excel-templates/:key — a blank copy of a form's Excel export (keys in services/excelTemplates.js)
router.get('/excel-templates/:key', async (req, res) => {
  try {
    const wb = await generateTemplate(req.params.key);
    if (!wb) return res.status(404).json({ error: 'Unknown template' });
    res.attachment(`${TEMPLATES[req.params.key].title.replace(/[^A-Za-z0-9]+/g, '_')}_Blank_Template.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Export failed' });
  }
});

// GET /api/admin/submissions/:id/excel — download as Excel
router.get('/submissions/:id/excel', async (req, res) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: req.params.id },
      include: { user: true, documents: true }
    });
    if (!submission) return res.status(404).json({ error: 'Not found' });
    const wb = submission.formType === 'CRS' ? await generateExcelCRS(submission)
      : submission.formType === 'ISI' ? await generateExcelISI(submission)
      : submission.formType === 'WPC' ? await generateExcelWPC(submission)
      : submission.formType === 'ISI_RENEWAL' ? await generateExcelISIRenewal(submission)
      : submission.formType === 'PESO' ? await generateExcelPESO(submission)
      : await generateExcel(submission);
    res.attachment(`${submission.user.username}_BIS_Form.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Export failed' });
  }
});

// Labels like "Datasheet / catalogue" would otherwise become nested folders, and Windows rejects \ / : * ? " < > | and trailing dots or spaces
const zipSafe = (name) => String(name).replace(/\s*[\\/:*?"<>|]+\s*/g, ' - ').replace(/[. ]+$/, '').trim();

// GET /api/admin/submissions/:id/docs — download all docs as ZIP
router.get('/submissions/:id/docs', async (req, res) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: req.params.id },
      include: { user: true, documents: true }
    });
    if (!submission) return res.status(404).json({ error: 'Not found' });
    res.attachment(`${submission.user.username}_documents.zip`);
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.on('error', (err) => { console.error('ZIP failed:', err.message); res.destroy(); });
    archive.pipe(res);
    // Several files in one slot can share a name; number the repeats so none overwrites another on unzip
    const used = new Set();
    for (const doc of submission.documents) {
      try {
        const stream = await getObjectStream(doc.filePath);
        let name = `${zipSafe(doc.fieldLabel)}/${zipSafe(doc.fileName)}`;
        for (let i = 2; used.has(name); i++) name = `${zipSafe(doc.fieldLabel)}/(${i}) ${zipSafe(doc.fileName)}`;
        used.add(name);
        // A file breaking mid-transfer would otherwise leave the ZIP waiting forever
        stream.on('error', (err) => { console.error(`ZIP source ${doc.filePath} failed:`, err.message); archive.abort(); res.destroy(); });
        archive.append(stream, { name });
      } catch (err) {
        console.error(`Skipping missing document ${doc.filePath}:`, err.message);
      }
    }
    await archive.finalize();
  } catch (err) {
    console.error(err);
    if (res.headersSent) return res.destroy(); // mid-stream: an error reply is impossible, just cut the download
    res.status(500).json({ error: 'ZIP export failed' });
  }
});

// PATCH /api/admin/submissions/:id/unlock — allow client to re-edit
router.patch('/submissions/:id/unlock', async (req, res) => {
  try {
    const submission = await prisma.submission.update({
      where: { id: req.params.id },
      data: { status: 'IN_PROGRESS' }
    });
    res.json(submission);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
