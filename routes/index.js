module.exports = (app) => {
  app.use("/auth", require("./auth"));
  app.use("/users", require("./users"));
  app.use("/admin", require("./admin"));
  app.use("/", require("./learning"));
};
