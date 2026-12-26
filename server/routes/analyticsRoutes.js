const express = require('express');
const { getAnalytics } = require('../controllers/analyticsController');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, requireAdmin, getAnalytics);

module.exports = router;
