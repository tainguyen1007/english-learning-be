const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { fail } = require('../utils/api');
async function authenticate(req, res, next) {
 const header = req.headers.authorization;
 if (!header || !/^Bearer \S+$/i.test(header)) fail(401, 'Please login with Bearer token');
 let payload;
 try { payload = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
 catch { fail(401, 'Invalid or expired token'); }
 const mongoose = require('mongoose');
 if (!mongoose.isObjectIdOrHexString(payload._id)) fail(401, 'Invalid token');
 const user = await User.findById(payload._id);
 if (!user || user.status !== 'active') fail(401, 'Account unavailable');
 req.user = user; req.data = { _id: user._id, role: user.role }; next();
}
function admin(req, res, next) { if (req.user.role !== 'admin') fail(403, 'Admin permission required'); next(); }
module.exports = { authenticate, admin, checkPermission: authenticate, checkAdmin: admin };
