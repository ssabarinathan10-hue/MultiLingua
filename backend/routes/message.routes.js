const express = require('express');
const MessageController = require('../controllers/message.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), MessageController.list);
router.post('/', requireRole('admin', 'employee'), MessageController.create);

module.exports = router;
