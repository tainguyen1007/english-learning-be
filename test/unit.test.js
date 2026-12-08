const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pick, page, get } = require("../utils/api");
const { admin } = require("../middleware/Auth");
const User = require("../models/User");
const Course = require("../models/Course");
const Section = require("../models/Section");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const Progress = require("../models/LessonProgress");

const id = "507f1f77bcf86cd799439011";

/* ---------------- utils/api.js ---------------- */

test("UT-01 pick chỉ giữ các trường trong danh sách cho phép", () => {
  assert.deepEqual(
    pick({ fullName: "Tai", role: "admin", status: "blocked" }, ["fullName"]),
    { fullName: "Tai" },
  );
  assert.deepEqual(pick({}, ["fullName"]), {});
});

test("UT-02 pick từ chối body không phải object", () => {
  for (const body of [null, undefined, "text", 123, ["a"]]) {
    assert.throws(
      () => pick(body, ["a"]),
      (e) => e.status === 400,
    );
  }
});

test("UT-03 page dùng giá trị mặc định và tính skip đúng", () => {
  assert.deepEqual(page({}), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(page({ page: "3", limit: "10" }), {
    page: 3,
    limit: 10,
    skip: 20,
  });
});

test("UT-04 page kiểm tra giá trị biên của limit và page", () => {
  assert.equal(page({ limit: "1" }).limit, 1);
  assert.equal(page({ limit: "100" }).limit, 100);
  for (const q of [
    { limit: "0" },
    { limit: "101" },
    { page: "0" },
    { page: "-1" },
    { page: "1.5" },
    { page: "abc" },
    { page: "100001" },
  ]) {
    assert.throws(
      () => page(q),
      (e) => e.status === 400,
      JSON.stringify(q),
    );
  }
});

test("UT-05 get trả 400 với id sai định dạng và 404 khi không tìm thấy", async () => {
  const Model = { modelName: "Course", findById: async () => null };
  await assert.rejects(get(Model, "abc"), (e) => e.status === 400);
  await assert.rejects(
    get(Model, id),
    (e) => e.status === 404 && e.message === "Course not found",
  );
  const found = await get(
    { modelName: "Course", findById: async () => ({ _id: id }) },
    id,
  );
  assert.equal(found._id, id);
});

/* ---------------- middleware/Auth.js ---------------- */

test("UT-06 middleware admin chỉ cho vai trò admin đi tiếp", () => {
  let called = false;
  admin({ user: { role: "admin" } }, {}, () => {
    called = true;
  });
  assert.equal(called, true);
  assert.throws(
    () => admin({ user: { role: "student" } }, {}, () => {}),
    (e) => e.status === 403,
  );
});

/* ---------------- models ---------------- */

test("UT-07 User: email sai định dạng, mật khẩu < 6 ký tự, vai trò lạ bị từ chối", () => {
  const err = new User({
    email: "khong-phai-email",
    password: "123",
    role: "teacher",
  }).validateSync();
  assert.ok(err.errors.email);
  assert.ok(err.errors.password);
  assert.ok(err.errors.role);
});

test("UT-08 User: giá trị mặc định là student / active và email được chuẩn hóa", () => {
  const user = new User({ email: "  Tai@Example.COM ", password: "123456" });
  assert.equal(user.validateSync(), undefined);
  assert.equal(user.role, "student");
  assert.equal(user.status, "active");
  assert.equal(user.email, "tai@example.com");
  assert.equal(User.schema.path("password").options.select, false);
});

test("UT-09 Course: trình độ phải thuộc khung CEFR, trạng thái mặc định draft", () => {
  const base = { title: "English", slug: "English-A1", createdBy: id };
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
    assert.equal(
      new Course({ ...base, level }).validateSync(),
      undefined,
      level,
    );
  }
  assert.ok(new Course({ ...base, level: "D1" }).validateSync().errors.level);
  const course = new Course({ ...base, level: "A1" });
  assert.equal(course.status, "draft");
  assert.equal(course.slug, "english-a1");
});

test("UT-10 Course: bắt buộc tên, slug, người tạo; tên tối đa 200 ký tự", () => {
  const err = new Course({ level: "A1" }).validateSync();
  assert.ok(err.errors.title && err.errors.slug && err.errors.createdBy);
  assert.ok(
    new Course({
      title: "x".repeat(201),
      slug: "s",
      level: "A1",
      createdBy: id,
    }).validateSync().errors.title,
  );
  assert.equal(
    new Course({
      title: "x".repeat(200),
      slug: "s",
      level: "A1",
      createdBy: id,
    }).validateSync(),
    undefined,
  );
});

test("UT-11 Section / Lesson: vị trí phải là số nguyên không âm", () => {
  assert.equal(
    new Section({ courseId: id, title: "Unit", position: 0 }).validateSync(),
    undefined,
  );
  assert.ok(
    new Section({ courseId: id, title: "Unit", position: 0.5 }).validateSync(),
  );
  assert.ok(
    new Section({ courseId: id, title: "Unit", position: -1 }).validateSync(),
  );
  assert.equal(
    new Lesson({ sectionId: id, title: "L", position: 2 }).validateSync(),
    undefined,
  );
  assert.ok(
    new Lesson({ sectionId: id, title: "L", position: 1.5 }).validateSync(),
  );
});

test("UT-12 Section / Lesson: tên chương, tên bài học không được rỗng", () => {
  assert.ok(
    new Section({ courseId: id, title: "   ", position: 0 }).validateSync()
      .errors.title,
  );
  assert.ok(
    new Lesson({ sectionId: id, title: "", position: 0 }).validateSync().errors
      .title,
  );
});

test("UT-13 Enrollment / LessonProgress: giá trị mặc định và chỉ mục duy nhất", () => {
  assert.equal(new Enrollment({ userId: id, courseId: id }).status, "active");
  assert.ok(
    new Enrollment({
      userId: id,
      courseId: id,
      status: "paused",
    }).validateSync().errors.status,
  );
  const progress = new Progress({ userId: id, courseId: id, lessonId: id });
  assert.equal(progress.completed, false);
  assert.equal(progress.completedAt, null);
  const unique = (Model) =>
    Model.schema
      .indexes()
      .filter(([, o]) => o.unique)
      .map(([f]) => Object.keys(f).join(","));
  assert.deepEqual(unique(Enrollment), ["userId,courseId"]);
  assert.deepEqual(unique(Progress), ["userId,lessonId"]);
});
