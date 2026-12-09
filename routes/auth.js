const express = require("express");
const { createUser, login } = require("../controllers/authController");
const router = express.Router();

router.post("/createUser", createUser);
router.post("/login", login);

module.exports = router;