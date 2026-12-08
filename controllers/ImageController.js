const User = require("../models/User");
const Course = require("../models/Course");
const images = require("../services/images");
const { get, fail } = require("../utils/api");
const { configured } = require("../config/cloudinary");

exports.avatarTarget = (req, res, next) => {
  req.imageTarget = req.user;
  next();
};
exports.courseTarget = async (req, res, next) => {
  req.imageTarget = await get(Course, req.params.courseId);
  next();
};
exports.ready = (req, res, next) => {
  configured();
  next();
};
function change(Model, field, kind, deleting = false) {
  return async (req, res) => {
    const target = req.imageTarget;
    const previous = target[field]?.publicId || null;
    if (deleting && !previous) return res.json({ data: { [field]: null } });
    const nextImage = deleting
      ? null
      : await images.upload(req.file.buffer, kind, target._id.toString());
    const filter = { _id: target._id, [`${field}.publicId`]: previous };
    let updated;
    try {
      updated = await Model.findOneAndUpdate(
        filter,
        { $set: { [field]: nextImage } },
        { new: true, runValidators: true },
      );
    } catch (error) {
      if (nextImage) await images.cleanup(nextImage.publicId);
      throw error;
    }
    if (!updated) {
      if (nextImage) await images.cleanup(nextImage.publicId);
      fail(409, "Resource changed during upload; reload and retry");
    }
    const cleaned = await images.cleanup(previous);
    res.json({
      data: { [field]: updated[field] },
      ...(!cleaned
        ? {
            warning:
              "Image saved; old Cloudinary asset cleanup requires retry by administrator",
          }
        : {}),
    });
  };
}
exports.avatar = change(User, "avatar", "avatars");
exports.thumbnail = change(Course, "thumbnail", "courses");
