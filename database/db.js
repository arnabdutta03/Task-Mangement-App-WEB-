import mongoose from 'mongoose';
import config from '../config/config.js';
const Schema = mongoose.Schema;


await mongoose.connect(config.databaseUrl)
.then(() => console.log("DB connected"))
.catch(err => console.error("DB Error:", err.message))


const UserSchema = new Schema({
    username: { type: String, unique: true },
    email: { type: String, unique: true },
    password: String,
});


const TodoSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User'},
    text: String,
    completed: Boolean,
});


const User = mongoose.model('User', UserSchema, 'users');
const Todo = mongoose.model('Todo', TodoSchema, 'todos');

export { User, Todo }