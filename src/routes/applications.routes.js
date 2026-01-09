const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const auth = require("../middleware/auth");
const requireRole = require("../middleware/roles");
const Job = require("../models/Job");
const User = require("../models/User");
const Application = require("../models/Application");
const { scoreResume } = require("../services/aiScore");
const { sendMail } = require("../config/mailer");

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/\s+/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 }, // 4MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") return cb(new Error("Only PDF allowed"));
    cb(null, true);
  },
});

// Apply to job (jobseeker)
router.post("/:jobId", auth, requireRole("jobseeker"), upload.single("resume"), async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ message: "Job not found" });

  if (!req.file) return res.status(400).json({ message: "Resume PDF required" });

  const coverLetter = req.body.coverLetter || "";

  // AI scoring
  const { score, label } = await scoreResume({
    resumePath: req.file.path,
    jobDescription: job.description,
  });

  const app = await Application.create({
    job: job._id,
    applicant: req.user.id,
    resumeUrl: req.file.path,
    coverLetter,
    aiScore: score,
    aiLabel: label,
  });

  // email to employer (optional)
  try {
    const employer = await User.findById(job.createdBy);
    if (employer?.email) {
      await sendMail({
        to: employer.email,
        subject: `New application: ${job.title}`,
        text: `You received a new application.\nAI Score: ${score}/100 (${label})\n`,
      });
    }
  } catch {}

  res.status(201).json({ applicationId: app._id, aiScore: score, aiLabel: label });
});

module.exports = router;
