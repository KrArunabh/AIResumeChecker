//This is my file upload middleware. It accepts one PDF, puts it in memory, and rejects anything else. multer is the library that reads uploaded file
const multer= require("multer");
const ApiError= require("../utils/ApiError");

const MAX_BYTES=5*1024*1024  //5mb


const upload=multer({
    storage:multer.memoryStorage(),  //memoryStorage()-keeps the file in main memory , not in the disk
    limits:{fileSize:MAX_BYTES,files:1}, 
    fileFilter:(req,file,cb)=>{     //fileFilter:- decides whether to accept the file or not
        if(file.mimetype !== "application/pdf"){   //mimetype is the file tpe
             return cb(ApiError.badRequest("Only PDF files are accepted"));
        }
    //In fileFilter, cb is a callback, a function multer gives you to report your decision:
    //cb(error);        // reject with an error
    //cb(null, true);   // no error, accept
    cb(null,true);
    },
});

//The file's bytes are in req.file.buffer, which is what extractText needs.

// upload.single(field) creates a middleware for one file. You call it yourself so that you can turn its errors into your own messages.

// A MulterError (such as a file that's too large) becomes a 400.
// Any other error is passed on.
// With no file, it returns "No file uploaded".
// Otherwise next() runs your route.

const uploadPdf=(field="file")=>(req,res,next)=>{
    upload.single(field)(req,res,(err)=>{
        if(err instanceof multer.MulterError){
            if(err.code==="LIMIT_FILE_SIZE"){
                return next(ApiError.badRequest("Pdf exceeds 5MB limit"));
            }
            return next(ApiError.badRequest(err.message));
        }
        if(err) return next(err);
        if(!req.file) return next (ApiError.badRequest("No file uploaded"));
        next();
    });
};


module.exports= {uploadPdf};