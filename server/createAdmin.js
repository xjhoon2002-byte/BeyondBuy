import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';
import UserModel from './models/Users.js';

const createAdmin=async()=>{
    const {MONGO_URI,ADMIN_FNAME,ADMIN_LNAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
    if(!ADMIN_FNAME || !ADMIN_LNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD)
        throw new Error("Set ADMIN_FNAME, ADMIN_LNAME, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.");

    await mongoose.connect(MONGO_URI);
    console.log("MongoDB Atlas connected successfully!");

    const cleanEmail=ADMIN_EMAIL.trim().toLowerCase();
    const hpass=await bcrypt.hash(ADMIN_PASSWORD,10);
    const user=await UserModel.findOne({email:cleanEmail});
    if(user){
        user.fname=ADMIN_FNAME.trim();
        user.lname=ADMIN_LNAME.trim();
        user.password=hpass;
        user.role="admin";
        user.emailVerified=true;
        user.verificationToken=undefined;
        user.verificationExpires=undefined;
        await user.save();
        console.log(cleanEmail+" already had an account and was promoted to admin with the .env details.");
    }
    else{
        const newadmin=new UserModel({fname:ADMIN_FNAME.trim(),lname:ADMIN_LNAME.trim(),email:cleanEmail,password:hpass,role:"admin",emailVerified:true});
        await newadmin.save();
        console.log("Admin account created for "+cleanEmail);
    }

    await mongoose.disconnect();
}

createAdmin().catch((error)=>{
    console.error("Error in creating admin:",error.message);
    process.exit(1);
});
