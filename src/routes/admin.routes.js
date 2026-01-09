const express = require("express");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/roles");
const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");

const router = express.Router();

router.get("/stats", auth, requireRole("admin"), async (req, res) => {
  const users = await User.countDocuments();
  const jobs = await Job.countDocuments();
  const applications = await Application.countDocuments();
  const employers = await User.countDocuments({ role: "employer" });

  res.json({ users, jobs, applications, employers });
});

module.exports = router;
