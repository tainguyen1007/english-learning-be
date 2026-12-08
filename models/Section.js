const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const sectionSchema = new Schema(
  {
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    position: {
      type: Number,
      required: true,
      min: 0,
      validate: [Number.isInteger, "Position must be an integer."],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Section", sectionSchema);
