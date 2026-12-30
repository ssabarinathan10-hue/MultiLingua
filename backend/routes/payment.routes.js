const express = require('express');
const PaymentController = require('../controllers/payment.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), PaymentController.list);
router.post('/', requireRole('admin'), PaymentController.create);
router.put('/:id', requireRole('admin'), PaymentController.update);

module.exports = router;
