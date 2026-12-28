const {PDFParse}= require("pdf-parse");
const ApiError= require("../utils/ApiError");

async function extractText(buffer){
    let parser;
    try{
        //buffer is the PDF's raw bytes held in memory, as you'd get from an upload.
        parser= new PDFParse({data:buffer});
    //By default, recent versions of pdf-parse add page markers such as -- 1 of 3 -- to the text. A scanned PDF with several pages could then pass the 50-character check with no real text. Turn the markers off:
        const result= await  parser.getText({ pageJoiner: "" });

        const text=(result.text || "").trim();
        if(!text || text.length<50){
            throw ApiError.badRequest(
                "Could not extract readable text - is this a scanned/image-only PDF?"
            )
        }
        return {
            text,
            meta:{
                numPages:result.pages?.length ?? result.numpages ?? null,
            },
        };
    }catch(err){
//If it's already my ApiError, pass it on unchanged. This is where isOperational is useful. Any other error becomes a 400 "Failed to parse PDF".
        if(err.isOperational) throw err;
        throw ApiError.badRequest("Failed to parse PDF:"+ err.message);
    }finally{
//finally always runs, whether it succeeded or failed. destroy() frees the parser's memory, and the inner try stops a cleanup error from replacing the real result.
        try{
            await parser?.destroy?.();
        }catch{
            /*nothing to catch here*/
        }
    }
}

module.exports={extractText};