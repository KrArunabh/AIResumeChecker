const express= require('express');
const {z}=require("zod");
const mongoose=require("mongoose");

const asyncHandler= require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const {requireAuth}=require("../middleware/auth");
const {validate}=require("../middleware/validate");
const {uploadPdf}=require("../middleware/upload");
const {analyzeLimiter}=require("../middleware/rateLimiter")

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
    await ResumeVersion.deleteMany({ resumeId: resume._id });
    await resume.deleteOne();
    res.json({ ok: true });
  })
);

//upload PDF → extract text → parse with AI → create Resume → create Version → link them

module.exports = router;
