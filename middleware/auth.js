// auth.js

import express from 'express';
import jwt from 'jsonwebtoken'
import { User, Todo } from '../database/db.js'
import config from '../config/config.js';
import cookieParser from 'cookie-parser';
import cors from 'cors'

const app = express();

app.use(express.json())
app.use(cookieParser());


// Authentication middleware
const auth = async (req, res, next) => {

    try {
        const token = req.cookies.token;

        if (!token) {
            const clearAuthCookie = () => {
                res.clearCookie("token", {
                    httpOnly: config.cookie.httpOnly,
                    secure: config.cookie.secure,
                    sameSite: config.cookie.sameSite,
                });
            };
            return res.status(401).json({ success: false, type: "AUTH_ERROR", message: "Session expired. Please login again." });
        }


        const decoded = jwt.verify(token, config.secret);

        const user = await User.findById(decoded.id)

        if (!user) {
            res.clearCookie("token", {
                httpOnly: config.cookie.httpOnly,
                secure: config.cookie.secure,
                sameSite: config.cookie.sameSite,
            });
            return res.status(401).json({ success: false, type: "AUTH_ERROR", message: "Unauthorized user" });
        }

        req.userId = user._id.toString();

        next()

    } catch (err) {

        // handle expired token separately
        if (err.name === "TokenExpiredError") {

            res.clearCookie("token", {
                httpOnly: config.cookie.httpOnly,
                secure: config.cookie.secure,
                sameSite: config.cookie.sameSite,
            });

            return res.status(401).json({
                success: false,
                type: "TOKEN_EXPIRED",
                message: "Session expired. Please login again."
            });
        }

        // invalid token handling
        return res.status(401).json({
            success: false,
            type: "AUTH_ERROR",
            message: "Unauthorized user"
        });
    }
}


export default auth