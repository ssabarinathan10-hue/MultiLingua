const express = require('express');
const EmployeeController = require('../controllers/employee.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), EmployeeController.list);
router.post('/', requireRole('admin'), EmployeeController.create);
router.get('/:id', requireRole('admin'), EmployeeController.getById);
router.put('/:id', requireRole('admin'), EmployeeController.update);
router.delete('/:id', requireRole('admin'), EmployeeController.remove);

module.exports = router;
