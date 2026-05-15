//server.js

// All the imports
import express from 'express';


const app = express();
app.use(express.json())

app.use('/', userRoutes);
app.use('/', todoRoutes);

// All the routers
import userRoutes from './routes/userRoutes.js';
import todoRoutes from './routes/todoRoutes.js';


app.listen(3000, "0.0.0.0", () => {
    console.log("Server running");
});
