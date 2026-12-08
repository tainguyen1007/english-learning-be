const Course = require("../models/Course");
const Section = require("../models/Section");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const Progress = require("../models/LessonProgress");
const { fail, pick, get, list } = require("../utils/api");
const courseFields = [
  "title",
  "slug",
  "summary",
  "description",
  "level",
  "status",
];
const sectionFields = ["title", "position"];
const lessonFields = ["title", "content", "position"];
function dates(doc) {
  if (doc.status === "published" && !doc.publishedAt)
    doc.publishedAt = new Date();
  if (doc.status !== "published") doc.publishedAt = null;
  if ("archivedAt" in doc)
    doc.archivedAt = doc.status === "archived" ? new Date() : null;
}
async function getCurriculum(courseId) {
  const sections = await Section.find({ courseId })
    .sort({ position: 1, _id: 1 })
    .lean();

  const lessons = await Lesson.find({
    sectionId: { $in: sections.map((s) => s._id) },
  })
    .select()
    .sort({ position: 1, _id: 1 })
    .lean();
  return sections.map((section) => ({
    ...section,
    lessons: lessons.filter(
      (lesson) => String(lesson.sectionId) === String(section._id),
    ),
  }));
}

async function getCourseStats(courseIds) {
  if (!courseIds.length) return new Map();

  const stats = await Section.aggregate([
    {
      $match: {
        courseId: { $in: courseIds },
      },
    },
    {
      $lookup: {
        from: Lesson.collection.name,
        localField: "_id",
        foreignField: "sectionId",
        pipeline: [{ $count: "total" }],
        as: "lessonCount",
      },
    },
    {
      $group: {
        _id: "$courseId",
        totalSections: { $sum: 1 },
        totalLessons: {
          $sum: {
            $ifNull: [{ $arrayElemAt: ["$lessonCount.total", 0] }, 0],
          },
        },
      },
    },
  ]);

  return new Map(
    stats.map(({ _id, totalSections, totalLessons }) => [
      String(_id),
      { totalSections, totalLessons },
    ]),
  );
}

async function published(id) {
  const course = await get(Course, id);
  if (course.status !== "published") fail(404, "Course not found");
  return course;
}

// Xác định người gọi có phải admin không ở route công khai (token không bắt buộc).
async function isAdminRequest(req) {
  const header = req.headers.authorization;
  if (!header || !/^Bearer \S+$/i.test(header)) return false;
  try {
    const payload = require("jsonwebtoken").verify(
      header.split(" ")[1],
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] },
    );
    const user = await require("../models/User").findById(payload._id);
    return !!user && user.status === "active" && user.role === "admin";
  } catch {
    return false;
  }
}

async function enrolled(user, courseId) {
  if (
    !(await Enrollment.exists({ userId: user._id, courseId, status: "active" }))
  )
    fail(403, "Enrollment required");
}
exports.catalog = async (req, res) => {
  const { search, level, status } = req.query;

  // Khách / học viên chỉ thấy khóa học đã xuất bản; admin được lọc theo mọi trạng thái.
  const filter = {};
  if (await isAdminRequest(req)) {
    if (typeof status === "string" && status) filter.status = status;
  } else {
    filter.status = "published";
  }

  if (typeof search === "string" && search.trim()) {
    const keyword = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.title = {
      $regex: keyword,
      $options: "i",
    };
  }

  if (typeof level === "string" && level) {
    filter.level = level;
  }

  const result = await list(Course, filter, req.query);

  const statsMap = await getCourseStats(
    result.data.map((course) => course._id),
  );

  result.data = result.data.map((course) => {
    const item =
      typeof course.toObject === "function" ? course.toObject() : course;

    const stats = statsMap.get(String(item._id));

    return {
      ...item,
      totalSections: stats?.totalSections ?? 0,
      totalLessons: stats?.totalLessons ?? 0,
    };
  });

  return res.json(result);
};
exports.course = async (req, res) => {
  const { slug } = req.params;

  const course = await Course.findOne({
    slug,
  }).lean();

  if (!course || (course.status !== "published" && !(await isAdminRequest(req)))) {
    return res.status(404).json({ error: "Course not found" });
  }

  const curriculum = await getCurriculum(course._id);

  const lessons = curriculum.reduce(
    (total, section) => total + section.lessons.length,
    0,
  );

  return res.json({
    data: {
      ...course,
      curriculum,
      totalSections: curriculum.length,
      totalLessons: lessons,
    },
  });
};
exports.lesson = async (req, res) => {
  const lesson = await get(Lesson, req.params.lessonId);
  const section = await get(Section, lesson.sectionId);
  await published(section.courseId);

  if (!lesson.isPreview && req.user.role !== "admin")
    await enrolled(req.user, section.courseId);
  res.json({ data: lesson });
};
exports.createCourse = async (req, res) => {
  const doc = new Course({
    ...pick(req.body, courseFields),
    createdBy: req.user._id,
  });
  dates(doc);
  await doc.save();
  res.status(201).json({ data: doc });
};
exports.updateCourse = async (req, res) => {
  const doc = await get(Course, req.params.courseId);
  Object.assign(doc, pick(req.body, courseFields));
  dates(doc);
  await doc.save();
  res.json({ data: doc });
};
exports.deleteCourse = async (req, res) => {
  const doc = await get(Course, req.params.courseId);
  if (
    (await Section.exists({ courseId: doc._id })) ||
    (await Enrollment.exists({ courseId: doc._id }))
  )
    fail(409, "Khóa học đang có người đăng ký hoặc đang tồn tại chương");
  await doc.deleteOne();
  await require("../services/images").cleanup(doc.thumbnail?.publicId);
  res.status(204).end();
};
exports.sections = async (req, res) => {
  await get(Course, req.params.courseId);
  res.json(
    await list(Section, { courseId: req.params.courseId }, req.query, {
      position: 1,
      _id: 1,
    }),
  );
};
exports.createSection = async (req, res) => {
  await get(Course, req.params.courseId);
  const doc = await Section.create({
    ...pick(req.body, sectionFields),
    courseId: req.params.courseId,
  });
  res.status(201).json({ data: doc });
};
exports.updateSection = async (req, res) => {
  const doc = await get(Section, req.params.sectionId);
  Object.assign(doc, pick(req.body, sectionFields));
  await doc.save();
  res.json({ data: doc });
};
const mongoose = require("mongoose");
exports.deleteSection = async (req, res) => {
  await mongoose.connection.transaction(async (session) => {
    const doc = await Section.findById(req.params.sectionId).session(session);

    if (!doc) {
      const error = new Error("Section not found");
      error.status = 404;
      throw error;
    }

    const { _id, courseId, position } = doc;

    await Lesson.deleteMany({ sectionId: _id }, { session });

    await doc.deleteOne({ session });

    await Section.updateMany(
      {
        courseId,
        position: { $gt: position },
      },
      { $inc: { position: -1 } },
      { session },
    );
  });

  res.status(204).end();
};
exports.createLesson = async (req, res) => {
  await get(Section, req.params.sectionId);
  const doc = new Lesson({
    ...pick(req.body, lessonFields),
    sectionId: req.params.sectionId,
  });
  dates(doc);
  await doc.save();
  res.status(201).json({ data: doc });
};
exports.updateLesson = async (req, res) => {
  const doc = await get(Lesson, req.params.lessonId);
  Object.assign(doc, pick(req.body, lessonFields));
  dates(doc);
  await doc.save();
  res.json({ data: doc });
};
exports.deleteLesson = async (req, res) => {
  const session = await Lesson.db.startSession();

  try {
    await session.withTransaction(async () => {
      const doc = await Lesson.findById(req.params.lessonId).session(session);

      if (!doc) {
        fail(404, "Lesson not found");
      }

      const { _id, sectionId, position } = doc;

      await Lesson.deleteOne({ _id }, { session });

      await Lesson.updateMany(
        {
          sectionId,
          position: { $gt: position },
        },
        {
          $inc: { position: -1 },
        },
        { session },
      );
    });

    res.status(204).end();
  } finally {
    await session.endSession();
  }
};
exports.enroll = async (req, res) => {
  await published(req.params.courseId);
  const data = await Enrollment.findOneAndUpdate(
    { userId: req.user._id, courseId: req.params.courseId },
    { $set: { status: "active" } },
    { upsert: true, new: true, runValidators: true },
  );
  res.status(200).json({ data });
};
exports.myCourses = async (req, res) => {
  const result = await list(
    Enrollment,
    {
      userId: req.user._id,
      status: "active",
    },
    req.query,
  );

  const enrollments = await Enrollment.populate(result.data, {
    path: "courseId",
    select: "title slug level description thumbnail",
  });

  const courseIds = enrollments
    .filter((enrollment) => enrollment.courseId)
    .map((enrollment) => enrollment.courseId._id);

  const statsMap = await getCourseStats(courseIds);

  result.data = enrollments.map((enrollment) => {
    const item =
      typeof enrollment.toObject === "function"
        ? enrollment.toObject()
        : enrollment;

    const { courseId, ...rest } = item;

    if (!courseId) {
      return {
        ...rest,
        course: null,
      };
    }

    const stats = statsMap.get(String(courseId._id));

    return {
      ...rest,
      course: {
        ...courseId,
        totalSections: stats?.totalSections ?? 0,
        totalLessons: stats?.totalLessons ?? 0,
      },
    };
  });

  return res.json(result);
};
exports.enrollments = async (req, res) => {
  await get(Course, req.params.courseId);
  res.json(
    await list(Enrollment, { courseId: req.params.courseId }, req.query),
  );
};
exports.complete = async (req, res) => {
  const { completed } = req.body ?? {};

  if (typeof completed !== "boolean") {
    fail(400, "completed must be a boolean");
  }

  const lesson = await get(Lesson, req.params.lessonId);
  const section = await get(Section, lesson.sectionId);

  await published(section.courseId);
  await enrolled(req.user, section.courseId);

  const data = await Progress.findOneAndUpdate(
    {
      userId: req.user._id,
      lessonId: lesson._id,
    },
    [
      {
        $set: {
          userId: req.user._id,
          lessonId: lesson._id,
          courseId: section.courseId,
          completed,
          completedAt: completed
            ? {
                $cond: [
                  { $eq: ["$completed", true] },
                  { $ifNull: ["$completedAt", "$$NOW"] },
                  "$$NOW",
                ],
              }
            : null,
        },
      },
    ],
    {
      upsert: true,
      new: true,
      updatePipeline: true,
    },
  );

  return res.json({ data });
};

exports.progress = async (req, res) => {
  const { courseId } = req.params;
  await published(courseId);
  await enrolled(req.user, courseId);

  const sections = await Section.find({ courseId })
    .sort({ position: 1, _id: 1 })
    .select("_id")
    .lean();

  const lessons = await Lesson.find({
    sectionId: { $in: sections.map((s) => s._id) },
  })
    .sort({ position: 1, _id: 1 })
    .select("_id sectionId isRequired")
    .lean();

  const progress = await Progress.find({
    userId: req.user._id,
    lessonId: { $in: lessons.map((l) => l._id) },
  }).lean();

  const done = new Set(
    progress.filter((p) => p.completed).map((p) => String(p.lessonId)),
  );

  const lessonsBySection = new Map();

  for (const lesson of lessons) {
    const sectionId = String(lesson.sectionId);

    if (!lessonsBySection.has(sectionId)) {
      lessonsBySection.set(sectionId, []);
    }

    lessonsBySection.get(sectionId).push(lesson);
  }

  let nextLessonId = null;

  for (const section of sections) {
    const sectionLessons = lessonsBySection.get(String(section._id)) ?? [];

    const nextLesson = sectionLessons.find(
      (lesson) => !done.has(String(lesson._id)),
    );

    if (nextLesson) {
      nextLessonId = nextLesson._id;
      break;
    }
  }

  // Lesson chưa có trường isRequired nên mọi bài học đều được tính vào tiến độ.
  const required = lessons.filter((l) => l.isRequired !== false);

  const completedRequired = required.filter((l) =>
    done.has(String(l._id)),
  ).length;

  return res.json({
    data: {
      totalLessons: lessons.length,
      completedLessons: done.size,
      requiredLessons: required.length,
      completedRequired,
      percent: required.length
        ? Math.round((completedRequired / required.length) * 100)
        : 0,
      nextLessonId,
      lessons: progress,
    },
  });
};
