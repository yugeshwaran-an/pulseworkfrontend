const bcrypt = require("bcryptjs");
const User = require("../models/user");
const { getClient } = require("./supabaseClient");

const createInitialAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) return;
  if (!email || !password) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to create an admin");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }

  const existingAdmin = await User.findFirstAdmin();
  if (existingAdmin) {
    console.log("An admin account already exists; initial admin setup skipped");
    return;
  }

  const existingUser = await User.findByEmail(email);
  if (existingUser) {
    throw new Error("ADMIN_EMAIL is already used by a non-admin account");
  }

  await User.create({
    email,
    name: process.env.ADMIN_NAME?.trim() || "Administrator",
    password: await bcrypt.hash(password, 12),
    role: "admin",
  });
  console.log(`Initial admin account created for ${email}`);
};

exports.connect = async () => {
  const { error } = await getClient()
    .from("app_users")
    .select("id")
    .limit(1);
  if (error) {
    throw new Error(`Supabase connection failed: ${error.message}`);
  }

  console.log("Supabase connection is successful");
  await createInitialAdmin();
};
