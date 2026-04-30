const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema({
  questionId: String,
  questionText: String,
  answerText: String,
  savedAt: { type: Date, default: Date.now },
});

const interviewAnswersSchema = new mongoose.Schema({
  interviewId: { type: String, required: true, unique: true },
  answers: [answerSchema],
  lastSavedAt: { type: Date, default: Date.now },
});


module.exports = mongoose.model("InterviewAnswers", interviewAnswersSchema);
