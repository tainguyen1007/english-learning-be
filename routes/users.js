const router = require("express").Router();
const c = require("../controllers/UserController");
const { authenticate, admin } = require("../middleware/Auth");
const image = require("../controllers/ImageController");
const { uploadImage } = require("../middleware/UploadImage");
router.use(authenticate);
router.post(
  "/me/avatar",
  image.avatarTarget,
  image.ready,
  uploadImage,
  image.avatar,
);
router.get("/me", c.info);
router.patch("/me", c.update);
router.get("/", admin, c.list);
router.post("/", admin, c.create);
router.patch("/:id", admin, c.manage);
module.exports = router;
