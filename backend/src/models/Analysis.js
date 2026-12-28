const mongoose = require("mongoose");
//This model stores the result of the AI reviewing one resume version: its ATS score, problems, strengths and suggested rewrites


//stores a problem with title,severity,explanation and fix
const issuesSchema= new mongoose.Schema({
   title:{type:String,required:true},
   severity:{type:String,enum:["low","medium","high"],default:"medium"},
   explanation:String,
   fix:String,
},
  {_id:false}
);

//something good with evidence
const strengthSchema= new mongoose.Schema(
    {title:{type:String,required:true},evidence:String},
    {_id:false}
);

//an original bullet point, a better version and why
const bulletRewritesSchema= new mongoose.Schema(
{
   section:String, //e.g exeperience
   original:{type:String,required:true},
   rewritten:{type:String,required:true},
   rationale:String,
},
   {_id:true} //we want ids so that frontend can target individual rewrites
);


//four scores, each from 0 to 25
const scoreBreakdownSchema=new mongoose.Schema(
    {
        keywords:{type:Number,min:0,max:25},
        formatting:{type:Number,min:0,max:25},
        impact:{type:Number,min:0,max:25},
        clarity:{type:Number,min:0,max:25},
    },
    {_id:false}
);

//the main schema
const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
      required: true,
      index: true,
    },
    versionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeVersion",
      required: true,
      index: true,
    },
    atsScore: { type: Number, min: 0, max: 100, required: true },
    scoreBreakdown: scoreBreakdownSchema,
    issues: { type: [issuesSchema], default: [] },
    strengths: { type: [strengthSchema], default: [] },
    bulletRewrites: { type: [bulletRewritesSchema], default: [] },
    keywordsPresent: { type: [String], default: [] },
    keywordsMissing: { type: [String], default: [] },
    summary: { type: String, default: "" },
    model: { type: String, required: true },
    //how much the Ai Request used tokens
    promptTokens: Number,   
    responseTokens: Number,
  },
  { timestamps: true }
);

module.exports=mongoose.model("Analysis",analysisSchema);