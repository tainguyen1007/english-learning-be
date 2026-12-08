const User = require("../models/User");
const bcrypt = require("bcrypt");
const { fail, pick, get, list } = require("../utils/api");
exports.info = (req, res) => res.json({ data: req.user });
exports.update = async (req, res) => {
  Object.assign(req.user, pick(req.body, ["fullName"]));
  await req.user.save();
  res.json({ data: req.user });
};
exports.list = async (req, res) => {
  const { search, role, status } = req.query;
  const filter = {};

  if (typeof search === "string" && search.trim()) {
    const keyword = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.fullName = { $regex: keyword, $options: "i" };
  }

  if (typeof role === "string" && role) {
    filter.role = role;
  }

  if (typeof status === "string" && status) {
    filter.status = status;
  }

  return res.json(await list(User, filter, req.query));
};
exports.create = async (req, res) => {
  const {
    fullName,
    email,
    password,
    role = "student",
    status = "active",
  } = pick(req.body, ["fullName", "email", "password", "role", "status"]);

  const existingEmail = await User.exists({
    email: email,
  });

  if (existingEmail) {
    fail(409, "Email đã tồn tại");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  let user;

  try {
    user = await User.create({
      fullName: fullName.trim(),
      email: email,
      password: hashedPassword,
      role,
      status,
    });
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Email đã tồn tại");
    }

    throw error;
  }

  const userData = user.toObject();
  delete userData.password;

  return res.status(201).json({
    message: "Tạo user thành công",
    data: userData,
  });
};
exports.manage = async (req, res) => {
  const user = await get(User, req.params.id);
  if (user._id.equals(req.user._id))
    fail(400, "Không thể điều chỉnh trạng thái hay vai trò của bản thân");
  Object.assign(user, pick(req.body, ["fullName", "role", "status"]));
  await user.save();
  res.json({ data: user });
};
