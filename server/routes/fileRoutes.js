import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { UPLOADS_DIR } from '../middleware/upload.js';

const router = Router();

router.get('/download/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found.' });
  }
  const downloadAs = req.query.name ? path.basename(String(req.query.name)) : safeName;
  res.download(fullPath, downloadAs);
});

export default router;
