const express= require('express');
const {z}=require("zod");
const mongoose=require("mongoose");

const asyncHandler= require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const {requireAuth}=require("../middleware/auth");
const {validate}=require("../middleware/validate");
const {uploadPdf}=require("../middleware/upload");

const {analyzeLimiter}=require("../middleware/rateLimiter");
const Analysis=require("../models/Analysis");
const {analyzeResume}=require("../services/geminiService");

const{diffText,summarize}=require("../services/diffService");

const Resume= require("../models/Resume");
const ResumeVersion= require("../models/ResumeVersion");

const {extractText} = require("../services/pdfService");
const {parseResume:parseStructured}=require("../services/structuredParser");

const router=express.Router();
router.use(requireAuth); /// every route below can be used only if you are logged in

//objectIdSchema checks that an ID has a valid MongoDB format. .refine() adds your own rule in Zod.
const objectIdSchema=z
   .string()
   .refine((v)=>mongoose.isValidObjectId(v),{message:"Invalid Id"});


const idParam=z.object({id:objectIdSchema});

//loadOwnedResume searches by the resume's ID and the logged-in user's ID, so users can't open each other's resumes.
async function loadOwnedResume(req){
    const resume=await Resume.findOne({
        _id:req.params.id,
        userId:req.user._id,
    });
    if(!resume) throw ApiError.notFound("Resume not found");
     return resume;
}

//loadVersion does the same kind of check: the version must belong to that resume.
async function loadVersion(resumeId,versionId){
    const version=await ResumeVersion.findOne({_id:versionId,resumeId});
    if(!version) throw ApiError.notFound("Version not found");
    return version;
}

router.post(
  "/",
  analyzeLimiter,
  uploadPdf("file"),
  asyncHandler(async (req, res) => {
    const { text, meta } = await extractText(req.file.buffer);
    const parsedSections = await parseStructured(text);

    const title =
      (req.body.title || "").trim() ||
      req.file.originalname.replace(/\.pdf$/i, "") ||
      "Untitled Resume";

    const resume = await Resume.create({
      userId: req.user._id,
      title,
      latestVersionNumber: 1,
    });

    const version = await ResumeVersion.create({
      resumeId: resume._id,
      versionNumber: 1,
      label: "V1",
      rawText: text,
      parsedSections,
      sourceType: "upload",
      parentVersionId: null,
    });

    resume.currentVersionId = version._id;
    await resume.save();

    res.status(201).json({ resume, version, meta });
  })
);

//list your resumes, newest update first
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ updatedAt: -1 }) //sort by newest first
      .lean(); //returns plain object which is faster when you only read
    res.json({ resumes });
  })
);

//one resume and its versions
router.get(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
    const versions = await ResumeVersion.find({ resumeId: resume._id })
      .sort({ versionNumber: 1 })
      .select("-rawText")  //leaves out the long text
      .lean();
    res.json({ resume, versions });
  })
);

//one single  version of that resumes multiple versions
router.get(
  "/:id/versions/:versionId",
  validate(
    z.object({ id: objectIdSchema, versionId: objectIdSchema }),
    "params"
  ),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
    const version = await loadVersion(resume._id, req.params.versionId);
    res.json({ version });
  })
);

//delete a resume and its versions
router.delete(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
     await Analysis.deleteMany({ resumeId: resume._id });   //also delete the analyses related to that resume 
     await ResumeVersion.deleteMany({ resumeId: resume._id }); //delete the versions
     await resume.deleteOne();   //delete resume
    res.json({ ok: true });
  })
);
//upload PDF → extract text → parse with AI → create Resume → create Version → link them


//analyis portion
//find analysis → load its version → pick rewrites → edit the text → re-parse → save new version
const analyzeBody = z.object({
  versionId: objectIdSchema.optional(),
  targetRole: z.string().trim().max(120).optional(),
});

//sends a version to Gemini, saves the result, links it to the version
router.post(
  "/:id/analyze",
  analyzeLimiter,
  validate(idParam, "params"),
  validate(analyzeBody),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);

    const versionId = req.body.versionId || resume.currentVersionId;
    if (!versionId) throw ApiError.badRequest("No version to analyze");
    const version = await loadVersion(resume._id, versionId);

    const { analysis, model, promptTokens, responseTokens } =
      await analyzeResume({
        rawText: version.rawText,
        targetRole: req.body.targetRole,
      });

    const saved = await Analysis.create({
      userId: req.user._id,
      resumeId: resume._id,
      versionId: version._id,
      atsScore: analysis.atsScore,
      scoreBreakdown: analysis.scoreBreakdown,
      issues: analysis.issues,
      strengths: analysis.strengths,
      bulletRewrites: analysis.bulletRewrites,
      keywordsPresent: analysis.keywordsPresent,
      keywordsMissing: analysis.keywordsMissing,
      summary: analysis.summary,
      model,
      promptTokens,
      responseTokens,
    });

      version.latestAnalysisId=saved._id;
      await version.save();
      res.status(201).json({analysis:saved});
  })
);
//all analyses of a resume, newest first
router.get(
  "/:id/analyses",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
    const analyses = await Analysis.find({ resumeId: resume._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ analyses });
  })
);

//the latest analysis of one version, or null
router.get(
  "/:id/versions/:versionId/analysis",
  validate(
    z.object({ id: objectIdSchema, versionId: objectIdSchema }),
    "params"
  ),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
    const version = await loadVersion(resume._id, req.params.versionId);
    const analysis = await Analysis.findOne({
      resumeId: resume._id,
      versionId: version._id,
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ analysis: analysis || null });
  })
);


const rewriteBody= z.object({
   analysisId:objectIdSchema,
   rewriteIds:z.array(objectIdSchema).optional(), //omit or empty means apply all
   label: z.string().trim().max(40).optional(),
});

function applyRewritesToText(rawText,rewrites){
  let result=rawText;
  for(const r of rewrites){
    if(!r.original || !r.rewritten) continue;
    const idx=result.indexOf(r.original);
    if(idx!==-1){
      result = result.slice(0, idx) + r.rewritten + result.slice(idx + r.original.length);
    }else{
      //fallback:append as strengthned alternative line
       result += `\n${r.rewritten}`;
    }
  }
  return result;
}

function patchBulletsInSections(sections, rewrites) {
  if (!sections) return null;
  const cloned = JSON.parse(JSON.stringify(sections));
  for (const r of rewrites) {
    if (!r?.original || !r?.rewritten) continue;
    for (const exp of cloned.experience || []) {
      if (!Array.isArray(exp.bullets)) continue;
      exp.bullets = exp.bullets.map((b) =>
        b === r.original ? r.rewritten : b
      );
    }
  }
  return cloned;
}

function looksEmpty(sections) {
  if (!sections) return true;
  const b = sections.basics || {};
  const hasIdentity = b.name || b.email || b.title;
  const hasBody =
    sections.summary ||
    sections.experience?.length ||
    sections.education?.length ||
    sections.skills?.length;
  return !hasIdentity && !hasBody;
}

//applies the rewrites and creates a new version
router.post(
  "/:id/rewrite",
   analyzeLimiter,
  validate(idParam, "params"),
  validate(rewriteBody),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);

    const analysis = await Analysis.findOne({
      _id: req.body.analysisId,
      resumeId: resume._id,
    });
    if (!analysis) throw ApiError.notFound("Analysis not found");

    const baseVersion = await loadVersion(resume._id, analysis.versionId);

    const selected = req.body.rewriteIds?.length
      ? analysis.bulletRewrites.filter((r) =>
          req.body.rewriteIds.includes(r._id.toString())
        )
      : analysis.bulletRewrites;

    if (!selected.length) {
      throw ApiError.badRequest("No rewrites selected to apply");
    }

    const newRaw = applyRewritesToText(baseVersion.rawText, selected);

    // Safety net: pre-build a structured copy from the base version with the
    // chosen bullets swapped in, so V2 never lands with empty sections even if
    // Gemini's re-parse fails.
    const patchedFromBase = patchBulletsInSections(
      baseVersion.parsedSections,
      selected
    );
    const reparsed = await parseStructured(newRaw);
  const finalParsed = looksEmpty(reparsed) ? patchedFromBase : reparsed;

  const nextNumber = resume.latestVersionNumber + 1;

  const newVersion = await ResumeVersion.create({
    resumeId: resume._id,
    versionNumber: nextNumber,
    label: req.body.label?.trim() || `V${nextNumber}`,
    rawText: newRaw,
    parsedSections: finalParsed,
    sourceType: "rewrite",
    parentVersionId: baseVersion._id,
  });

  resume.latestVersionNumber = nextNumber;
  resume.currentVersionId = newVersion._id;
  await resume.save();

  res.status(201).json({
    version: newVersion,
    appliedCount: selected.length,
  });
})
);

const diffQuery = z.object({
  from: objectIdSchema,
  to: objectIdSchema,
  mode: z.enum(["words", "lines"]).optional(),
});

//shows what changed between two versions
router.get(
  "/:id/diff",
  validate(idParam, "params"),
  validate(diffQuery, "query"),
  asyncHandler(async (req, res) => {
    const resume = await loadOwnedResume(req);
    const [fromV, toV] = await Promise.all([    //Promise.all([...])	runs both loads together and waits for both
      loadVersion(resume._id, req.query.from),
      loadVersion(resume._id, req.query.to),
    ]);

    const parts = diffText(fromV.rawText, toV.rawText, req.query.mode);
    res.json({
      from: { id: fromV._id, label: fromV.label, versionNumber: fromV.versionNumber },
      to: { id: toV._id, label: toV.label, versionNumber: toV.versionNumber },
      parts,
      stats: summarize(parts),
    });
  })
);

module.exports = router;
