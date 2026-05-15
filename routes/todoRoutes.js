import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken'
import cors from 'cors'

import { User, Todo } from '../database/db.js'
import config from '../config/config.js';
import auth from '../middleware/auth.js';

const todoRouter = express.Router();
todoRouter.use(express.json())
todoRouter.use(cookieParser());

todoRouter.use(cors({
    origin: "http://127.0.0.1:5500",
    credentials: true
}));


// setInterval(auth, 3000)

// Add Todo request
todoRouter.post('/add-todo', auth, async (req, res) => {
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
todoRouter.get('/get-todos', auth, async (req, res) => {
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
todoRouter.delete('/delete-todo', auth, async (req, res) => {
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
todoRouter.put('/done-todo', auth, async (req, res) => {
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
todoRouter.put('/edit-todo', auth, async (req, res) => {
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
todoRouter.post('/logout', auth, (req, res) => {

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



export default todoRouter;