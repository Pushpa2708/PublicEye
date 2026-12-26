const express = require('express');
const {
  createReport,
  listReports,
  trackReport,
  updateReportStatus
} = require('../controllers/reportController');
const { protect, requireAdmin } = require('../middleware/auth');
const uploadReportPhoto = require('../middleware/reportUpload');

const router = express.Router();

router.post('/', protect, uploadReportPhoto, createReport);
router.get('/', protect, listReports);
router.get('/track/:trackingId', trackReport);
router.patch('/:id/status', protect, requireAdmin, updateReportStatus);

module.exports = router;
