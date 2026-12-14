import mongoose from 'mongoose';

const UserSchema=mongoose.Schema({
    fname:{type:String,required:true},
    lname:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    password:{type:String,required:true},
    role:{type:String,enum:["user","admin"],default:"user"},
});

const UserModel=mongoose.model("Users",UserSchema,"Users");
export default UserModel;
