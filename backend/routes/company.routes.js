const express = require('express');
const CompanyController = require('../controllers/company.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), CompanyController.list);
router.post('/', requireRole('admin'), CompanyController.create);
router.get('/:id', requireRole('admin'), CompanyController.getById);
router.put('/:id', requireRole('admin'), CompanyController.update);
router.delete('/:id', requireRole('admin'), CompanyController.remove);

module.exports = router;
