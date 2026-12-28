const dotenv = require("dotenv");
const path = require("path");


//__dirname:-built-in variable that gives you the folder in which This file is in
//path.resolve:- combines the starting folder and the directions into one full path
//this line finds your .env file and then loads its value in the program
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
//if env consists of value like PORT=4000, then process.env.PORT="4000" (a string)


const required = ["MONGO_URI", "JWT_SECRET"]; //(must provide)
const missing = required.filter((key) => !process.env[key]);  //(check if something is missing from the required )

//if missing run this if condition
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1); //exit the program
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cookieName: process.env.COOKIE_NAME || "arr_token",
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://localhost:5174")
    .split(",") //cuts the string at every comma and make them array elements
    .map((o) => o.trim()) //remove spaces from both end for each item
    .filter(Boolean), //filter only keeps items that are true and Boolean is an inbuilt function that converts a value into true or false , an empty string becomes false;
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  isProd: process.env.NODE_ENV === "production",
};