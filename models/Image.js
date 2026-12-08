const { Schema } = require("mongoose");
module.exports = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    width: Number,
    height: Number,
    format: String,
    bytes: Number,
  },
  { _id: false },
);
