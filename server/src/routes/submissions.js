const express = require('express');
const multer = require('multer');
const { sendAdminAlert } = require('../services/emailService');
const { uploadObject, deleteObject } = require('../services/storage');
const { FORM_TYPES } = require('../constants');

const router = express.Router();
const prisma = require('../db');

// Multer config — buffer in memory, then streamed to R2 (no local disk involved)
// Server-wide cap = the largest per-field limit the client offers (PESO certificates/test reports).
// ponytail: files are buffered in RAM; on Render's 512 MB plan many simultaneous 20 MB uploads could exhaust it — stream to R2 if that happens
const MAX_UPLOAD_MB = 20;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, JPG, PNG, Word, or Excel files are allowed'));
  }
});

// Fetch a submission the logged-in user owns, or null. Every route below uses this
// as the single ownership-check chokepoint instead of repeating the guard per route.
async function ownSubmission(userId, submissionId, extra = {}) {
  const submission = await prisma.submission.findUnique({ where: { id: submissionId }, ...extra });
  if (!submission || submission.userId !== userId) return null;
  return submission;
}

// GET /api/submissions — list my forms, optionally filtered to one form type
router.get('/', async (req, res) => {
  try {
    const where = { userId: req.user.id };
    if (FORM_TYPES.includes(req.query.formType)) where.formType = req.query.formType;
    const submissions = await prisma.submission.findMany({
      where,
      select: { id: true, label: true, formType: true, status: true, updatedAt: true, createdAt: true },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/submissions — create a new form, optionally cloning formData from an existing one of the same type
router.post('/', async (req, res) => {
  try {
    const { label, cloneFromId } = req.body;
    if (!label || !label.trim()) return res.status(400).json({ error: 'Label is required' });
    const formType = FORM_TYPES.includes(req.body.formType) ? req.body.formType : 'FMCS';
    if (!req.user.allowedForms?.includes(formType)) {
      return res.status(403).json({ error: 'You do not have access to this form type. Contact Absolute Veritas to request access.' });
    }

    let formData = {};
    if (cloneFromId) {
      const source = await ownSubmission(req.user.id, cloneFromId);
      if (!source) return res.status(404).json({ error: 'Form to clone from was not found' });
      if (source.formType !== formType) return res.status(400).json({ error: 'Cannot clone from a form of a different type' });
      formData = source.formData;
    }

    const submission = await prisma.submission.create({
      data: { userId: req.user.id, label: label.trim(), formType, formData }
    });
    res.status(201).json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/submissions/:id — get one of my forms + its documents
router.get('/:id', async (req, res) => {
  try {
    const submission = await ownSubmission(req.user.id, req.params.id, {
      include: { documents: { orderBy: { uploadedAt: 'desc' } } }
    });
    if (!submission) return res.status(404).json({ error: 'Form not found' });
    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/submissions/:id — auto-save form data
router.put('/:id', async (req, res) => {
  try {
    const submission = await ownSubmission(req.user.id, req.params.id);
    if (!submission) return res.status(404).json({ error: 'Form not found' });
    // Check and save in one step: an autosave landing just after Submit must not flip the form back to In Progress
    const { count } = await prisma.submission.updateMany({
      where: { id: submission.id, status: { not: 'SUBMITTED' } },
      data: { formData: req.body.formData, status: 'IN_PROGRESS' }
    });
    if (!count) return res.status(403).json({ error: 'Form already submitted. Contact admin to unlock.' });
    res.json({ message: 'Saved' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Save failed' });
  }
});

// POST /api/submissions/:id/submit — final submit
router.post('/:id/submit', async (req, res) => {
  try {
    const submission = await ownSubmission(req.user.id, req.params.id);
    if (!submission) return res.status(404).json({ error: 'Form not found' });
    if (submission.status === 'SUBMITTED') return res.status(400).json({ error: 'Already submitted' });

    const updated = await prisma.submission.update({
      where: { id: submission.id },
      data: { formData: req.body.formData || submission.formData, status: 'SUBMITTED' },
      include: { user: true }
    });

    sendAdminAlert({ clientUsername: updated.user.username, submittedAt: updated.updatedAt }); // fire-and-forget, don't make the client wait on Brevo

    res.json({ message: 'Form submitted successfully', submission: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Submit failed' });
  }
});

// POST /api/submissions/:id/documents — upload a document to a specific form
router.post('/:id/documents', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    const { fieldKey, fieldLabel } = req.body;
    if (!fieldKey) return res.status(400).json({ error: 'fieldKey is required' });

    const submission = await ownSubmission(req.user.id, req.params.id);
    if (!submission) return res.status(404).json({ error: 'Form not found' });
    if (submission.status === 'SUBMITTED') return res.status(403).json({ error: 'Form already submitted. Contact admin to unlock.' });

    const existing = await prisma.document.findFirst({ where: { submissionId: submission.id, fieldKey } });

    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const objectKey = `${req.user.id}/${unique}-${req.file.originalname.replace(/\s+/g, '_')}`;
    await uploadObject(objectKey, req.file.buffer, req.file.mimetype);

    const doc = await prisma.document.create({
      data: {
        submissionId: submission.id,
        fieldKey,
        fieldLabel: fieldLabel || fieldKey,
        fileName: req.file.originalname,
        filePath: objectKey,
        mimeType: req.file.mimetype,
        fileSize: req.file.size
      }
    });
    // Remove the old file only once the new one is safely stored, so a failed upload never loses it
    if (existing) {
      // Delete the old file only if its row is gone, so no row is left pointing at a missing file
      await prisma.document.delete({ where: { id: existing.id } })
        .then(() => deleteObject(existing.filePath), err => console.error('Old document row not removed:', err.message));
    }
    res.status(201).json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// DELETE /api/submissions/:id/documents/:docId
router.delete('/:id/documents/:docId', async (req, res) => {
  try {
    const submission = await ownSubmission(req.user.id, req.params.id);
    if (!submission) return res.status(404).json({ error: 'Form not found' });
    if (submission.status === 'SUBMITTED') return res.status(403).json({ error: 'Form already submitted. Contact admin to unlock.' });
    const doc = await prisma.document.findUnique({ where: { id: req.params.docId } });
    if (!doc || doc.submissionId !== submission.id) return res.status(404).json({ error: 'Not found' });
    await deleteObject(doc.filePath);
    await prisma.document.delete({ where: { id: doc.id } });
    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

module.exports = router;
