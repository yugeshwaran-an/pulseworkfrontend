const express = require("express");
const app = express();
const data = require("./db/db");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/task");
const userRoutes = require("./routes/user");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: "*",
  }),
);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/task", taskRoutes);
app.use("/api/v1/user", userRoutes);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "The data is running properly",
  });
});

const port = process.env.PORT || 20000;
data
  .connect()
  .then(() => {
    app.listen(port, () => {
      console.log(`APP is running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Application startup failed:", error.message);
    process.exitCode = 1;
});