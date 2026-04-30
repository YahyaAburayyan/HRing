const mongoose = require("mongoose");
const logger = require("./logger");

async function connectMongo() {
  await mongoose.connect(process.env.MONGODB_URI);
  logger.info("[hring-backend] MongoDB connected");
}

module.exports = { connectMongo };
