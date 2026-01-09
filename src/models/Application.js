const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resumeUrl: { type: String, required: true }, // local file path for MVP
    coverLetter: { type: String, default: "" },
    aiScore: { type: Number, default: 0 },
    aiLabel: { type: String, default: "N/A" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Application", applicationSchema);
