const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const imageSchema = require("./Image");

const courseSchema = new Schema(
  {
    thumbnail: { type: imageSchema, default: null },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 220,
    },

    description: {
      type: String,
      maxlength: 30000,
      default: "",
    },

    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      required: true,
    },

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      required: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    publishedAt: {
      type: Date,
      default: null,
    },

    archivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

courseSchema.index({ slug: 1 }, { unique: true });

module.exports = mongoose.model("Course", courseSchema);
