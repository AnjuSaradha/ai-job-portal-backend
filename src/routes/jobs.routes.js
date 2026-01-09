const express = require("express");
const Job = require("../models/Job");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/roles");

const router = express.Router();

// Public: list jobs with simple search
router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  const filter = q
    ? { $or: [{ title: new RegExp(q, "i") }, { company: new RegExp(q, "i") }, { location: new RegExp(q, "i") }] }
    : {};

  const jobs = await Job.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ jobs });
});

router.get("/:id", async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ message: "Job not found" });
  res.json({ job });
});

// Employer: create job
router.post("/", auth, requireRole("employer"), async (req, res) => {
  const { title, company, location, type, salaryRange, description } = req.body;
  if (!title || !company || !location || !description) return res.status(400).json({ message: "Missing fields" });

  const job = await Job.create({
    title, company, location, type, salaryRange, description,
    createdBy: req.user.id
  });

  res.status(201).json({ job });
});

// Employer: list my jobs
router.get("/mine", auth, requireRole("employer"), async (req, res) => {
  const jobs = await Job.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
  res.json({ jobs });
});

// Employer: delete job
router.delete("/:id", auth, requireRole("employer"), async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!job) return res.status(404).json({ message: "Job not found" });

  await job.deleteOne();
  res.json({ ok: true });
});

module.exports = router;
    