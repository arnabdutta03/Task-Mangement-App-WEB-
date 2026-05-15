// userRoutes.js

import express from 'express';
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken'
import z from 'zod'
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import cors from 'cors'

import config from '../config/config.js';
import { User, Todo } from '../database/db.js'

const userRouter = express.Router();
userRouter.use(express.json());
userRouter.use(cookieParser());
userRouter.use(cors({
  origin: "http://127.0.0.1:5500",
  credentials: true
}));





// MODIFIED: login rate limiter
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,

    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});


// Signin request
userRouter.post('/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please enter Email and Password' })

    const userDetails = await User.findOne({ email }).lean()

    if (!userDetails)
      return res.status(400).json({ success: false, message: 'Please enter valid Email & Password' })

    const isMatch = await bcrypt.compare(password + config.pepper, userDetails.password);

    if (isMatch) {
      const token = jwt.sign({
        id: userDetails._id.toString(),
        username: userDetails.username
      }, config.secret, { expiresIn: "10m" })

      res.cookie("token", token, {
        httpOnly: config.cookie.httpOnly,
        secure: config.cookie.secure,
        sameSite: config.cookie.sameSite,
        maxAge: 10 * 60 * 1000
      });

      return res.status(200).json({ success: true, message: "You are successfully signin.", token: token })
    } else {
      return res.status(400).json({ success: false, message: "Unauthorized user" })
    }

  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: 'Failed to signin' });
  }

});



// Signup request
userRouter.post('/signup', async (req, res) => {

  try {

    const passwordSchema = z.string()
      .min(8, { message: "Password must be at least 8 characters" })
      .regex(/[A-Z]/, { message: "One uppercase character required" })
      .regex(/[a-z]/, { message: "One lowercase character required" })
      .regex(/[0-9]/, { message: "One number required" })
      .regex(/[^a-zA-Z0-9]/, { message: "One special character required" }); //inside []: ^ = NOT, outside []: ^ = includes 
    // example /^Hello/ it means the input text should starts with hello


    const Body = z.object({
      username: z.string().trim().min(4).max(16),
      email: z.string().trim().email(),
      password: passwordSchema
    })

    // MODIFIED: parse request body only once
    const result = Body.safeParse(req.body);

    if (!result.success)
      return res.status(400).json({ success: false, message: result.error.issues[0].message });

    // MODIFIED: use parsed validated data
    const { username, email, password } = result.data;

    if (!username || !email || !password)
      return res.status(400).json({ success: false, message: 'Please enter every details!' })

    const hashedPassword = await bcrypt.hash(password + config.pepper, config.salt);

    let DBres = await User.create({ username, email, password: hashedPassword });

    if (!DBres)
      return res.status(500).json({ success: false, message: 'Server Error please try again' })

    res.status(200).json({ success: true, message: 'User Successfully created, Please Login :)' })

  } catch (err) {

    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Email or Username already exists" });

    res.status(500).json({ success: false, message: 'Server error, Failed to signup the user' });
  }


});

// Export router
export default userRouter;