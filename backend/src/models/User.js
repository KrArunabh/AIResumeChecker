const mongoose=require("mongoose");
const bcrypt=require("bcrypt");


const userSchema = new mongoose.Schema({
    email:{
        type:String,
        required:[true,"Email is required"],
        unique:true,
        lowercase:true,
        match:[/^[^\s@]+@[^\s@]+\.[^\s@]+$/,"Invalid Email"],
        trim:true,
    },
    passwordHash:{type:String,required:true,select:false},  //select: false means passwordHash isn't returned by queries unless you ask for it
    name:{type:String,required:true,trim:true,maxlength:80},
},
   {timestamps:true}
);

//statics are called on the model: User.hashPassword("abc123"). The 12 sets how slow the hashing is, which makes guessing harder.
userSchema.statics.hashPassword=function(plain){
    return bcrypt.hash(plain,12);
};
//methods are called on one user: user.comparePassword("abc123"). this means that user. Both functions return a Promise, so use await.
userSchema.methods.comparePassword=function(plain){
    return bcrypt.compare(plain,this.passwordHash);
};
//toJSON runs automatically when a user is sent with res.json(user). It copies the user into a plain object and removes private fields.
//even if we accidentaly leaks the whole user object the hashed password will not get out
userSchema.methods.toJSON=function(){
     const obj=this.toObject();  //obj is a plain copy of user object
     delete obj.passwordHash;
     delete obj.__v;  //__v is the version number that Mongoose adds to every saved document by itself.
     return obj;
};

module.exports=mongoose.model("User",userSchema);