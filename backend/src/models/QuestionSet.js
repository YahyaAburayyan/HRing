const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({
  id: String,
  question: String,
  topic: String,
  difficulty: String,
  expectedAnswerHints: [String],
});

const questionSetSchema = new mongoose.Schema({
  jobOpeningId: { type: String, required: true, unique: true },
  questions: [questionSchema],
  totalEstimatedMinutes: Number,
  generatedAt: { type: Date, default: Date.now },
  version: { type: Number, default: 1 },
});


module.exports = mongoose.model("QuestionSet", questionSetSchema);
