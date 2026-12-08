const router = require("express").Router();
const c = require("../controllers/UserController");
const { authenticate, admin } = require("../middleware/Auth");
const image = require("../controllers/ImageController");
const { uploadImage } = require("../middleware/UploadImage");

module.exports = router;
