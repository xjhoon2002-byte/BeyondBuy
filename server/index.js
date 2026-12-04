import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import 'dotenv/config';
import bcrypt from 'bcrypt';

const app=express();

app.use(cors());
app.use(express.json());
const PORT=process.env.PORT || 3003;

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Atlas connected successfully!"))
    .catch((err) => console.error("MongoDB connection error:", err));
app.listen(PORT,()=>{
    console.log("Server connected at port no "+PORT)
});

app.post("/register",async(req,res)=>{
    try{
        const {fname,lname,email,password}=req.body;
        if(!fname || !lname || !email || !password)
            return res.status(400).send({message:"All fields are required.."});
        if(password.length<12 || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password))
            return res.status(400).send({message:"Password must be 12+ characters, including a number and a symbol.."});

        const cleanEmail=email.trim().toLowerCase();
        const user=await UserModel.findOne({email:cleanEmail});
        if(user){
            res.status(409).send({message:"User already exists.."})
        }
        else{
            const hpass=await bcrypt.hash(password,10);
            const newuser=new UserModel({fname:fname.trim(),lname:lname.trim(),email:cleanEmail,password:hpass});
            await newuser.save();
            res.send({message:"User Registered"});
        }
    }
    catch(error){
        res.status(500).send({message:"Error in Registration"});
    }
})

app.post("/login",async(req,res)=>{
    try{
        const {email,password}=req.body;
        if(!email || !password)
            return res.status(400).send({message:"Email and password are required.."});

        const user=await UserModel.findOne({email:email.trim().toLowerCase()});
        if(user){
            const match=await bcrypt.compare(password,user.password);
            if(match)
                res.send({user:{_id:user._id,fname:user.fname,lname:user.lname,email:user.email},message:"success"})
            else
                res.status(401).send({message:"Invalid email or password"})
        }
        else
            res.status(401).send({message:"Invalid email or password"});
    }
    catch(error){
        res.status(500).send({message:"Error in Login"});
    }
})
