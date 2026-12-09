const express = require("express");
const {
  createUser,
  createAdmin,
  getAllUsers,
  blockUser,
  deleteUser,
} = require("../controllers/userColtroller");
const router = express.Router();

router.post("/createUser", createUser);
router.post("/createAdmin", createAdmin);
router.get("/getAllUsers", getAllUsers);
router.post("/blockUser", blockUser);
router.delete("/deleteUser", deleteUser);

module.exports = router;
