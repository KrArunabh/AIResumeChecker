const express= require("express");
const asyncHandler= require("../utils/asyncHandler");
const {requireAuth} = require("../middleware/auth");

const Resume = require("../models/Resume");
const ResumeVersion=require("../models/ResumeVersion.js");
const Analysis=require("../models/Analysis.js");

const router=express.Router();
router.use(requireAuth);
//This route returns every version of all your resumes in one list, newest first, each with its ATS score. It suits a "Versions" page.

//the flow:-
 //1.Get your resumes
 //2.get all their versions
 //3.get the scores
 //4.Build the items. For each version, it adds the resume's title and its score. ?? null means "not analysed yet", and it keeps a real score of 0
 //5.Count all versions,uploads and rewrites
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const resumes = await Resume.find({ userId }).lean();
    const resumeIds = resumes.map((r) => r._id);
    const resumeMap = new Map(resumes.map((r) => [r._id.toString(), r]));

    const versions = await ResumeVersion.find({ resumeId: { $in: resumeIds } })
      .select("_id resumeId label versionNumber sourceType createdAt latestAnalysisId parentVersionId")
      .sort({ createdAt: -1 })
      .lean();

    const analysisIds = versions
      .map((v) => v.latestAnalysisId)
      .filter(Boolean);
    const analyses = analysisIds.length
      ? await Analysis.find({ _id: { $in: analysisIds } })
          .select("_id atsScore versionId")
          .lean()
      : [];
    const scoreByVersion = new Map(
      analyses.map((a) => [a.versionId.toString(), a.atsScore])
    );

    const items = versions.map((v) => {
      const resume = resumeMap.get(v.resumeId.toString());
      return {
        id: v._id,
        label: v.label,
        versionNumber: v.versionNumber,
        sourceType: v.sourceType,
        createdAt: v.createdAt,
        score: scoreByVersion.get(v._id.toString()) ?? null,
        resumeId: v.resumeId,
        resumeTitle: resume?.title || "Resume",
        parentVersionId: v.parentVersionId,
      };
    });

    const totals={
        all:items.length,
        uploads:items.filter((i)=>i.sourceType==="upload").length,
        rewrites:items.filter((i)=>i.sourceType==="rewrite").length,
    };

    res.json({versions:items,totals});
})
);

module.exports=router;