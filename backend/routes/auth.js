const express = require("express");
const router = express.Router();
const User = require("../user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware")

// user registration

router.post("/register", async (req,res) => {
    try{
        const {name, email, password} = req.body;

        // validation fields
        if(!name || !email || !password){
            return res.status(400).json({
                success:false,
                message:"All fields are required"
            })
        }
        //  check existing user
        const existingUser = await User.findOne({email});

        if(existingUser){
            return res.status(409).json({
                success:false,
                message: "Email already registered"
            });
        }
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // create User
        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });
        res.status(201).json({
            success:true,
            message:"User registered successfully",
            data:{
                id: user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message
        });
    }
})

router.post("/login", async (req,res) =>{
    try{
        const {email,password} =req.body;
        if(!email || !password){
            return res.status(400).json({
                success: false,
                message:"Email and Password are required"
            });
        }
        // find user
        const user = await User.findOne({email});

        if(!user){
            return res.status(404).json({
                success:false,
                message: "User not found"
            })
        }
        // compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );
        if(!isMatch){
            return res.status(401).json({
                success:false,
                message:"Invalid email or password"
            });
        }

        // Generate JWT Token
        const token = jwt.sign(
            {userId: user._id, role:user.role},
            process.env.JWT_SECRET,
            {expiresIn:"1d"}
        );
        res.status(200).json({
            success:true,
            message:"Login Successful",
            token,
            data:{
                id:user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message
        });
    }
});

// authentication route validation
router.get("/profile", authMiddleware, async (req,res) => {
    try{
        const user = await User.findById(req.user.userId).select("-password");

        if(!user){
            return res.status(404).json({
                success:false,
                message: "User not found"
            })
        }
        res.status(200).json({
            success:true,
            data:user
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message
        });
    }
})

module.exports = router;