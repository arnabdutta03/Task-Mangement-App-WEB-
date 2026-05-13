import express from 'express';
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit';
import cors from 'cors'
import config from './config/config.js';
import { User, Todo } from './db.js'
import cookieParser from 'cookie-parser';
import z from 'zod'

const app = express();
app.use(express.json())

app.use(cookieParser());

app.use(cors({
    origin: "http://127.0.0.1:5500",
    credentials: true
}));



// MODIFIED: trust proxy
app.set('trust proxy', 1);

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
app.post('/signin', async (req, res) => {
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
app.post('/signup', async (req, res) => {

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



// Add Todo request
app.post('/add-todo', auth, async (req, res) => {
    try {

        if (!req.body.text?.trim())
            return res.status(400).json({ success: false, message: "Empty input field" })

        const todo = req.body;
        const userId = req.userId

        if (!todo)
            return res.status(400).json({ success: false, message: "Bad Gateway" })

        let DBres = await Todo.create({
            userId: userId,
            text: todo.text,
            completed: todo.completed
        });

        if (!DBres) return res.status(400).json({ success: false, message: "Internal Server Error" })

        return res.status(200).json({ success: true, message: "Todo Inserted :)" })

    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to Add todo' });
    }
});



// Get Todo request
app.get('/get-todos', auth, async (req, res) => {
    try {
        const userId = req.userId

        if (!userId)
            return res.status(500).json({ success: false, message: "Internal Server Error" })

        // lean query for better performance
        const todos = await Todo.find({ userId }).lean();

        if (!todos)
            return res.status(500).json({ success: false, message: "Internal Server Error" })

        res.status(200).json({ success: true, todos: todos })

    } catch (err) {
        res.status(500).json({ message: 'Failed to Get todos' });
    }
});



// Delete Todo request
app.delete('/delete-todo', auth, async (req, res) => {
    try {
        const { todoId } = req.body;
        const userId = req.userId

        if (!todoId)
            return res.status(400).json({ success: false, message: "Bad Request" })


        const todo = await Todo.findOneAndDelete({ _id: todoId, userId: req.userId });

        if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

        res.status(200).json({ success: true, message: "Successfully deleted the todo" })

    } catch (err) {
        res.status(500).json({ message: 'Failed to delete todo' });
    }
});



// Done Todo request
app.put('/done-todo', auth, async (req, res) => {
    try {
        const { todoId, todoCompleted } = req.body;
        const userId = req.userId

        if (!todoId)
            return res.status(400).json({ success: false, message: "Internal Server Error" })

        const todo = await Todo.findByIdAndUpdate({ _id: todoId, userId: req.userId }, { completed: todoCompleted }, { returnDocument: 'after' });

        if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

        if (todo.completed === true) {
            return res.status(200).json({ success: true, message: "Todo marked as done" })
        } else {
            return res.status(200).json({ success: true, message: "Todo marked as undone" })
        }

    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to delete todo' });
    }
});



// Edit Todo request
app.put('/edit-todo', auth, async (req, res) => {
    try {

        const { todoId, todoDes } = req.body;
        const userId = req.userId

        // Validation
        if (!todoId || !todoDes)
            return res.status(400).json({ success: false, message: "Invalid request data" });

        // Update Todo
        let todo = await Todo.findByIdAndUpdate({ _id: todoId, userId: userId }, { text: todoDes }, { returnDocument: 'after' });

        // Todo not found
        if (!todo)
            return res.status(404).json({ success: false, message: "Todo not found" });

        // Success
        return res.status(200).json({ success: true, message: "Todo updated successfully" });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});


// Logout request
app.post('/logout', auth, (req, res) => {

    try {

       
        res.clearCookie("token", {
            httpOnly: config.cookie.httpOnly,
            secure: config.cookie.secure,
            sameSite: config.cookie.sameSite,
        });

        return res.status(200).json({ success: true, message: "Logged out successfully" });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});



app.listen(3000, "0.0.0.0", () => {
    console.log("Server running");
});
