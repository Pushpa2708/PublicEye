const express = require('express');
const { register, login, me, listAssignees } = require('../controllers/authController');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);
router.get('/assignees', protect, requireAdmin, listAssignees);

module.exports = router;
