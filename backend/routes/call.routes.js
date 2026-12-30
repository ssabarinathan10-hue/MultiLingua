const express = require('express');
const CallController = require('../controllers/call.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), CallController.list);
router.post('/', requireRole('admin', 'employee'), CallController.create);
router.get('/:id', requireRole('admin'), CallController.getById);

module.exports = router;
