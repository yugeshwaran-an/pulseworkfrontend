const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  return secret && secret.length >= 32 ? secret : null;
};

const publicUser = (user) => ({
  id: user._id,
  email: user.email,
  name: user.name,
  role: user.role,
  status: user.status,
});

exports.createUser = async (req, res) => {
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
      message: "User created successfully",
      data: publicUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }
    console.error("User signup failed:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.login = async (req, res) => {
  const secret = getJwtSecret();
  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "JWT_SECRET must be configured with at least 32 characters",
    });
  }

  try {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select("+password");
    if (
      !user ||
      !user.status ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { id: user._id.toString() },
      secret,
      { algorithm: "HS256", expiresIn: "8h" },
    );
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: publicUser(user),
      },
    });
  } catch (err) {
    console.error("Login failed:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
