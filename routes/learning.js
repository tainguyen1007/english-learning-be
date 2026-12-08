const router = require("express").Router();
const c = require("../controllers/LearningController");
const { authenticate, admin } = require("../middleware/Auth");
router.get("/courses", c.catalog);
router.get("/courses/:slug", c.course);
router.get("/lessons/:lessonId", authenticate, c.lesson);
router.post("/courses/:courseId/enrollments", authenticate, c.enroll);
router.get("/me/courses", authenticate, c.myCourses);
router.get("/courses/:courseId/progress/me", authenticate, c.progress);
router.put("/lessons/:lessonId/progress", authenticate, c.complete);
const image = require("../controllers/ImageController");
const { uploadImage } = require("../middleware/UploadImage");
router.use("/admin", authenticate, admin);
router.post(
  "/admin/courses/:courseId/thumbnail",
  image.courseTarget,
  image.ready,
  uploadImage,
  image.thumbnail,
);
router.post("/admin/courses", c.createCourse);
router.patch("/admin/courses/:courseId", c.updateCourse);
router.delete("/admin/courses/:courseId", c.deleteCourse);
router.post("/admin/courses/:courseId/sections", c.createSection);
router.patch("/admin/sections/:sectionId", c.updateSection);
router.delete("/admin/sections/:sectionId", c.deleteSection);
router.post("/admin/sections/:sectionId/lessons", c.createLesson);
router.patch("/admin/lessons/:lessonId", c.updateLesson);
router.delete("/admin/lessons/:lessonId", c.deleteLesson);
module.exports = router;
