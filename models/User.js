const mongoose = require("mongoose");
const validator = require("validator");
const Schema = mongoose.Schema;
const imageSchema = require("./Image");
require("dotenv").config();

const userSchema = new Schema(
  {
    avatar: { type: imageSchema, default: null },

    password: {
      type: String,
      select: false,
      minlength: [6, "Password must be at least 6 characters"],
      required: [true, "Please provide a password"],
    },

    email: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      validate: [validator.isEmail, "Please provide a valid email"],
      required: [true, "Please provide an email"],
    },

    fullName: {
      type: String,
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
