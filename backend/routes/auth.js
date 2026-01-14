const express = require('express');
const router = express.Router();
const { login, register, verify, getUsers, updateUser, deleteUser, setSecurityPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRole } = require('../middleware/validateRole');
const { tenantFilter } = require('../middleware/tenantFilter');

router.post('/login', login);
router.post('/register', protect, validateRole('admin'), register);
router.get('/verify', protect, verify);
router.get('/users', protect, validateRole('admin'), tenantFilter, getUsers);
router.put('/users/:id', protect, validateRole('admin'), updateUser);
router.delete('/users/:id', protect, validateRole('admin'), deleteUser);
router.put('/security-password', protect, setSecurityPassword);

module.exports = router;
