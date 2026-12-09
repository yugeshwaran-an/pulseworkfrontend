const express = require("express");
const {
  createTask,
  getTask,
  getRecentTasks,
  deleteTask,
  getAllTaskStats,
} = require("../controllers/taskController");
const router = express.Router();

router.post("/createTask", createTask);
router.get("/getAllTasks", getTask);
router.get("/getRecentTasks", getRecentTasks);
router.delete("/deleteTask", deleteTask);
router.get("/getAllTaskStats", getAllTaskStats);
router.get("/getRecentTaskStats", getRecentTasks);
router.get("/status/:status", getRecentTasks);
module.exports = router;