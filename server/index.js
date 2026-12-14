import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import 'dotenv/config';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const app=express();

app.use(cors());
app.use(express.json());
const PORT=process.env.PORT || 3003;

if(!process.env.JWT_SECRET){
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Atlas connected successfully!"))
    .catch((err) => console.error("MongoDB connection error:", err));
app.listen(PORT,()=>{
    console.log("Server connected at port no "+PORT)
});

const createToken=(user)=>{
    return jwt.sign({_id:user._id},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||"1d"});
}

const verifyToken=async(req,res,next)=>{
    const header=req.headers.authorization||"";
    if(!header.startsWith("Bearer "))
        return res.status(401).send({message:"Authentication required.."});
    try{
        const decoded=jwt.verify(header.slice(7),process.env.JWT_SECRET);
        const user=await UserModel.findById(decoded._id);
        if(!user)
            return res.status(401).send({message:"Invalid or expired session.."});
        req.user=user;
        next();
    }
    catch(error){
        return res.status(401).send({message:"Invalid or expired session.."});
    }
}

const requireAdmin=(req,res,next)=>{
    if(!req.user || req.user.role!=="admin")
        return res.status(403).send({message:"Admin access only.."});
    next();
}

app.post("/register",async(req,res)=>{
    try{
        const {fname,lname,email,password}=req.body;
        if(!fname || !lname || !email || !password)
            return res.status(400).send({message:"All fields are required.."});
        if(password.length<8 || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password))
            return res.status(400).send({message:"Password must be 8+ characters, including a number and a symbol.."});

        const cleanEmail=email.trim().toLowerCase();
        const user=await UserModel.findOne({email:cleanEmail});
        if(user){
            res.status(409).send({message:"User already exists.."})
        }
        else{
            const hpass=await bcrypt.hash(password,10);
            const newuser=new UserModel({fname:fname.trim(),lname:lname.trim(),email:cleanEmail,password:hpass,role:"user"});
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
                res.send({user:{_id:user._id,fname:user.fname,lname:user.lname,email:user.email,role:user.role},token:createToken(user),message:"success"})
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

app.post("/admin/login",async(req,res)=>{
    try{
        const {email,password}=req.body;
        if(!email || !password)
            return res.status(400).send({message:"Email and password are required.."});

        const user=await UserModel.findOne({email:email.trim().toLowerCase()});
        if(user){
            const match=await bcrypt.compare(password,user.password);
            if(!match)
                res.status(401).send({message:"Invalid email or password"})
            else if(user.role!=="admin")
                res.status(403).send({message:"This account does not have administrator access.."})
            else
                res.send({user:{_id:user._id,fname:user.fname,lname:user.lname,email:user.email,role:user.role},token:createToken(user),message:"success"})
        }
        else
            res.status(401).send({message:"Invalid email or password"});
    }
    catch(error){
        res.status(500).send({message:"Error in Admin Login"});
    }
})

app.get("/admin/overview",verifyToken,requireAdmin,async(req,res)=>{
    try{
        const totalUsers=await UserModel.countDocuments();
        const totalAdmins=await UserModel.countDocuments({role:"admin"});
        res.send({
            totalUsers,
            totalAdmins,
            admin:{_id:req.user._id,fname:req.user.fname,lname:req.user.lname,email:req.user.email,role:req.user.role}
        });
    }
    catch(error){
        res.status(500).send({message:"Error in loading admin overview"});
    }
})
