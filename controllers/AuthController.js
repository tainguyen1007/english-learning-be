const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { fail, pick } = require("../utils/api");

exports.register = async (req, res) => {
  const body = pick(req.body, ["email", "fullName", "password"]);
  if (typeof body.email !== "string" || typeof body.password !== "string")
    fail(400, "Vui lòng nhập email và mật khẩu");
  body.email = body.email.trim().toLowerCase();
  const existingEmail = await User.findOne({
    email: body.email,
  });
  if (existingEmail) {
    return fail(409, "Email đã tồn tại");
  }
  body.password = await bcrypt.hash(body.password, 10);
  const user = await User.create(body);
  user.toObject();
  res.status(201).json("Đăng ký thành công");
};
exports.login = async (req, res) => {
  const { email, password } = pick(req.body, ["email", "password"]);
  if (typeof email !== "string" || typeof password !== "string")
    fail(400, "Vui lòng nhập emaiil và mật khẩu");
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+password",
  );
  if (!user || !(await bcrypt.compare(password, user.password)))
    fail(401, "Email hoặc mật khẩu không đúng");
  if (user.status !== "active") fail(403, "Tài khoản đã bị khóa");
  const token = jwt.sign({ _id: user._id.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
  });
  const data = user.toObject();
  delete data.password;
  res.json({ data, token });
};
