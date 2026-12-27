const mongoose = require("mongoose");


//These are building blocks that describe the shape of nested data:

//  Schema	                       Holds
//linkSchema	             one link: label and URL
//basicsSchema	             name, title, contact details, list of links
//educationItemScehma	     one degree
// experienceItemSchema	     one job, with bullet points
// projectItemSchema	     one project, with tech and links
// certificationItemSchema	 one certificate

const linkSchema= new mongoose.Schema(
    {label:String,url:String},
    {_id:false}
);

const basicsSchema= new mongoose.Schema(
    {
        name:String,
        title:String,
        location:String,
        email:String,
        phone:String,
        links:[linkSchema],
    },
    {_id:false}
);

const educationItemScehma=new mongoose.Schema(
    {
        degree:String,
        school:String,
        location:String,
        period:String,
        details:String
    },
    {_id:false}
)

const experienceItemSchema= new mongoose.Schema(
    {
        company:String,
        role:String,
        location:String,
        period:String,
        bullets:[String],
    },
    {_id:false}
);

const projectItemSchema= new mongoose.Schema(
    {
        name:String,
        description:String,
        tech:[String],
        links:[linkSchema],
    },
    {_id:false}
);

const certificationItemSchema= new mongoose.Schema(
    {
        name:String,
        issuer:String,
        year:String,
    },
    {_id:false}
);

//[String] means a list of strings, 
// and [linkSchema] means a list of link objects. 
// {_id:false} stops Mongoose from giving each small object its own ID.


//parsedSectionSchema:-It combines the blocks into a whole resume. 
// The defaults mean a new version starts with empty text, lists and basics, not missing ones.
//  default: () => ({}) is a function that returns a new empty object each time.
const parsedSectionSchema= new mongoose.Schema(
    {
        basics:{type:basicsSchema,default:()=>({})},
        summary:{type:String,default:""},
        experience:{type:[experienceItemSchema],default:[]},
        education:{type:[educationItemScehma],default:[]},
        skills:{type:[String],default:[]},
        projects:{type:[projectItemSchema],default:[]},
        certifications:{type:[certificationItemSchema],default:[]},
        languages:{type:[String],default:[]},
        interests:{type:[String],default:[]},
    },
    {_id:false}
)


//resumeVersionSchema:- the main schema
// Field	          Meaning
// resumeId	         which resume this version belongs to
// versionNumber	 1, 2, 3... (your code must set it)
// label	         a name for the version
// rawText	         the resume as plain text
// parsedSections	 the same resume, organised
// sourceType	     only "upload" or "rewrite" (enum)
// parentVersionId	 the version it was made from
// latestAnalysisId	 its most recent analysis
const resumeVersionSchema= new mongoose.Schema(
    {
        resumeId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"Resume",
            required:true,
        },
        versionNumber:{
            type:Number,
            required:true,
            min:1,
        },
        label:{
            type:String,
            required:true,
            trim:true,
        },
        rawText:{
            type:String,
            required:true,
        },
        parsedSections:{
            type:parsedSectionSchema,
            default:()=>({}),
        },
        sourceType:{
            type:String,
            enum:["upload","rewrite"],
            required:true,
        },
        parentVersionId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"ResumeVersion",
            default:null,
        },
        latestAnalysisId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"Analysis",
            default:null,
        },
    },
    {
        timestamps:true
    }
);

//An index is a sorted lookup list that MongoDB keeps so it can find documents quickly, like the index at the back of a book. Without one, MongoDB has to check every document.

resumeVersionSchema.index({resumeId:1,versionNumber:1},{unique:true});
//This creates one index on two fields together, sorted by resume first, then by version number:
//unique:true guarantees that one resume can't have two versions with the same number.

module.exports=mongoose.model("ResumeVersion",resumeVersionSchema)
//This model stores one version of a resume. 
// If a user uploads a resume and then rewrites it, each is saved as a separate document.