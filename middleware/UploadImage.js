const multer = require("multer");
const { fail } = require("../utils/api");
const types = ["image/jpeg", "image/png", "image/webp"];
const parser = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
    fieldNameSize: 100,
  },
  fileFilter(req, file, cb) {
    if (!types.includes(file.mimetype))
      return cb(
        Object.assign(new Error("Only JPEG, PNG or WebP images are accepted"), {
          status: 415,
        }),
      );
    cb(null, true);
  },
}).single("image");
function detect(buffer) {
  if (
    buffer.length >= 3 &&
    buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
  )
    return "image/jpeg";
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png";
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
}
function uploadImage(req, res, next) {
  parser(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        error.status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        error.message =
          error.code === "LIMIT_FILE_SIZE"
            ? "Image must be at most 5 MiB"
            : "Send one file in field image and no other fields";
      }
      return next(error);
    }
    try {
      if (!req.file)
        fail(400, "Send multipart/form-data with one file named image");
      if (detect(req.file.buffer) !== req.file.mimetype)
        fail(415, "Image bytes do not match JPEG, PNG or WebP MIME type");
      next();
    } catch (err) {
      next(err);
    }
  });
}
module.exports = { uploadImage, detect };
