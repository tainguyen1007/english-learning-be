require("dotenv").config();

const { connect } = require("./config/database");
const app = require("./app");

const PORT = process.env.PORT || 3001;

const MODELS = [
  "User",
  "Course",
  "Section",
  "Lesson",
  "Enrollment",
  "LessonProgress",
];

function validateEnv() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must have at least 32 characters");
  }
  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL is required");
  }
}

async function start() {
  validateEnv();
  await connect();
  await Promise.all(MODELS.map((name) => require(`./models/${name}`).init()));
  return app.listen(PORT, () => console.log("Backend started"));
}

if (require.main === module) {
  start().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}

module.exports = { start };
