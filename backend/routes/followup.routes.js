const express = require('express');
const FollowupController = require('../controllers/followup.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), FollowupController.list);
router.post('/', requireRole('admin', 'employee'), FollowupController.create);
router.put('/:id', requireRole('admin', 'employee'), FollowupController.update);

module.exports = router;
