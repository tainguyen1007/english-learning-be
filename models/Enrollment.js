const { Schema, model } = require("mongoose");
const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    status: { type: String, enum: ["active", "cancelled"], default: "active" },
  },
  { timestamps: true },
);
schema.index({ userId: 1, courseId: 1 }, { unique: true });
module.exports = model("Enrollment", schema);
