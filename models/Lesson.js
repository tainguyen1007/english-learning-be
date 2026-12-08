const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const lessonSchema = new Schema(
  {
    sectionId: {
      type: Schema.Types.ObjectId,
      ref: "Section",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    content: {
      type: String,
      default: "",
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

module.exports = mongoose.model("Lesson", lessonSchema);
