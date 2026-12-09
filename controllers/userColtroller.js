const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

const getAdminFromRequest = async (req, res) => {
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

  try {
    const payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
    if (!payload || typeof payload === "string" || !payload.id) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }

    const user = await User.findById(payload.id).select(
      "name email role status",
    );
    if (!user || !user.status) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }
    if (user.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required",
      });
      return null;
    }
    return user;
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return null;
    }
    console.error("Admin authentication failed:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
    return null;
  }
};

const publicUser = (user) => ({
  id: user._id,
  email: user.email,
  name: user.name,
  role: user.role,
  status: user.status,
});

const handleError = (res, err, operation) => {
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid user id",
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists",
    });
  }
  console.error(`${operation} failed:`, err);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

exports.createUser = async (req, res) => {
  const admin = await getAdminFromRequest(req, res);
  if (!admin) return;

  try {
    const { email, name, password } = req.body;
    if (
      typeof email !== "string" ||
      typeof name !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !name.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide email, name, and password",
      });
    }

    const user = await User.create({
      email,
      name,
      password: await bcrypt.hash(password, 12),
      role: "user",
    });
    return res.status(201).json({
      success: true,
      data: publicUser(user),
      message: "User created successfully",
    });
  } catch (err) {
    return handleError(res, err, "Creating user");
  }
};

exports.createAdmin = async (req, res) => {
  const admin = await getAdminFromRequest(req, res);
  if (!admin) return;

  try {
    const { email, name, password } = req.body;
    if (
      typeof email !== "string" ||
      typeof name !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !name.trim() ||
      password.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide email, name, and a password of at least 12 characters",
      });
    }

    const user = await User.create({
      email: email.trim().toLowerCase(),
      name: name.trim(),
      password: await bcrypt.hash(password, 12),
      role: "admin",
    });
    return res.status(201).json({
      success: true,
      data: publicUser(user),
      message: "Admin created successfully",
    });
  } catch (err) {
    return handleError(res, err, "Creating admin");
  }
};

exports.getAllUsers = async (req, res) => {
  const admin = await getAdminFromRequest(req, res);
  if (!admin) return;

  try {
    const users = await User.find().select("email name role status");
    return res.status(200).json({
      success: true,
      data: users,
      message: "Users fetched successfully",
    });
  } catch (err) {
    return handleError(res, err, "Fetching users");
  }
};

exports.blockUser = async (req, res) => {
  const admin = await getAdminFromRequest(req, res);
  if (!admin) return;

  try {
    const { id } = req.body;
    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a user id",
      });
    }
    if (id === admin._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot block your own admin account",
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { status: false },
      { new: true, runValidators: true },
    ).select("email name role status");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      data: user,
      message: "User blocked successfully",
    });
  } catch (err) {
    return handleError(res, err, "Blocking user");
  }
};

exports.deleteUser = async (req, res) => {
  const admin = await getAdminFromRequest(req, res);
  if (!admin) return;

  try {
    const { id } = req.body;
    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a user id",
      });
    }
    if (id === admin._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (err) {
    return handleError(res, err, "Deleting user");
  }
};
