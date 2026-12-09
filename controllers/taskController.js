const User = require("../models/user");
const Task = require("../models/task");
const jwt = require("jsonwebtoken");

const getAuthenticatedUser = async (req, res) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    res.status(500).json({
      success: false,
      message: "JWT_SECRET must be configured with at least 32 characters",
    });
    return null;
  }

  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return null;
  }

  let payload;
  try {
    payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }
    console.error("Task authentication failed:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
    return null;
  }

  if (!payload || typeof payload === "string" || !payload.id) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return null;
  }

  try {
    const user = await User.findById(payload.id).select("role status");
    if (!user || !user.status) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }
    return user;
  } catch (err) {
    if (err.name === "CastError") {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }
    console.error("Task authentication failed:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
    return null;
  }
};

exports.createTask = async (req, res) => {
  try {
    const { taskName, taskDescription, priority, assignTo } = req.body;
    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }
    const checkUser = await User.findOne({ _id: assignTo });
    if (!checkUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (checkUser.status === false) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }
    const createTask = await Task.create({
      title: taskName,
      description: taskDescription,
      priority: priority,
      assignedTo: assignTo,
    });
    return res.status(200).json({
      success: true,
      message: "Task created successfully",
      data: createTask,
    });
  } catch (err) {
    return res.status(404).json({
      success: false,
      message: err.message,
    });
  }
};
exports.getTask = async (req, res) => {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  try {
    const taskFilter =
      user.role === "admin" ? {} : { assignedTo: user._id };
    const tasks = await Task.find(taskFilter)
      .sort({ _id: -1 })
      .populate("assignedTo", "name email");
    return res.status(200).json({
      success: true,
      data: tasks,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    console.error("Task lookup failed:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.getRecentTasks = async (req, res) => {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  const status =
    req.params.status !== undefined ? req.params.status : req.query.status;
  const validStatuses = ["pending", "in-progress", "completed"];
  if (
    status !== undefined &&
    (typeof status !== "string" || !validStatuses.includes(status))
  ) {
    return res.status(400).json({
      success: false,
      message: `Status must be one of: ${validStatuses.join(", ")}`,
    });
  }

  const taskFilter =
    user.role === "admin" ? {} : { assignedTo: user._id };
  if (status !== undefined) taskFilter.status = status;

  try {
    const tasks = await Task.find(taskFilter)
      .sort({ _id: -1 })
      .limit(5)
      .populate("assignedTo", "name email");
    return res.status(200).json({
      success: true,
      data: tasks,
      message: "Recent tasks fetched successfully",
    });
  } catch (err) {
    console.error("Recent task lookup failed:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.deleteTask = async (req, res) => {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  if (user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  try {
    console.log("Check function");
    const { id } = req.body;

    const deleteTask = await Task.findByIdAndDelete(id);
    if (!deleteTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    return res.status(404).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllTaskStats = async (req, res) => {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  try {
    const taskFilter =
      user.role === "admin" ? {} : { assignedTo: user._id };
    const taskCounts = await Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const stats = {
      totalTasks: 0,
      totalPendingTasks: 0,
      totalInProgressTasks: 0,
      totalCompletedTasks: 0,
    };

    for (const { _id: status, count } of taskCounts) {
      stats.totalTasks += count;
      if (status === "pending") stats.totalPendingTasks = count;
      if (status === "in-progress") stats.totalInProgressTasks = count;
      if (status === "completed") stats.totalCompletedTasks = count;
    }

    return res.status(200).json({
      success: true,
      data: stats,
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    console.error("Task stats lookup failed:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};