const express = require('express');
const PackageController = require('../controllers/package.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', PackageController.list);
router.post('/', requireRole('admin'), PackageController.create);
router.put('/:id', requireRole('admin'), PackageController.update);
router.delete('/:id', requireRole('admin'), PackageController.remove);

module.exports = router;
