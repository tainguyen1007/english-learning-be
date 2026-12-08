const mongoose = require('mongoose');
function fail(status, message) { const error = new Error(message); error.status = status; throw error; }
function pick(body, fields) {
 if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Body must be an object');
 return Object.fromEntries(fields.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
}
function page(query) {
 const page = Number(query.page || 1), limit = Number(query.limit || 20);
 if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100) fail(400, 'Invalid page or limit (1..100)');
 return { page, limit, skip: (page - 1) * limit };
}
async function list(Model, filter, query, sort = { createdAt: -1 }) {
 const { page: current, limit, skip } = page(query);
 const [data, total] = await Promise.all([Model.find(filter).sort(sort).skip(skip).limit(limit), Model.countDocuments(filter)]);
 return { data, pagination: { page: current, limit, total, totalPages: Math.ceil(total / limit) } };
}
async function get(Model, id) {
 if (!mongoose.isObjectIdOrHexString(id)) fail(400, 'Invalid id');
 const doc = await Model.findById(id); if (!doc) fail(404, `${Model.modelName} not found`); return doc;
}
module.exports = { fail, pick, page, list, get };
