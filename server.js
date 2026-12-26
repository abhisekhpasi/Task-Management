
const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = 3000;

// MongoDB Connection
const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

let tasksCollection;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use(express.static(__dirname));

// Validate MongoDB Task ID
function getTaskId(req, res) {
    const id = req.params.id;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        res.status(400).json({ message: "Invalid task ID" });
        return null;
    }

    return new ObjectId(id);
}

// Convert MongoDB document into API response
function formatTask(task) {
    if (!task) return null;

    const { _id, ...data } = task;

    return {
        id: _id.toString(),
        ...data
    };
}



// GET All Tasks / Filter by Category
app.get("/tasks", async (req, res) => {
    try {
        const { category } = req.query;

        const filter = category
            ? { category: { $regex: `^${category}$`, $options: "i" } }
            : {};

        const tasks = await tasksCollection.find(filter).toArray();

        res.status(200).json(tasks.map(formatTask));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to fetch tasks" });
    }
});

// GET Single Task
app.get("/tasks/:id", async (req, res) => {
    try {
        const taskId = getTaskId(req, res);
        if (!taskId) return;

        const task = await tasksCollection.findOne({ _id: taskId });

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json(formatTask(task));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to fetch task" });
    }
});

// POST - Create New Task
app.post("/tasks", async (req, res) => {
    try {
        const { name, priority, category, description, completed } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Task name is required" });
        }

        if (priority !== undefined && typeof priority !== "string") {
            return res.status(400).json({ message: "Priority must be a string" });
        }

        if (category !== undefined && typeof category !== "string") {
            return res.status(400).json({ message: "Category must be a string" });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({ message: "Description must be a string" });
        }

        if (completed !== undefined && typeof completed !== "boolean") {
            return res.status(400).json({ message: "Completed must be true or false" });
        }

        const newTask = {
            name: name.trim(),
            priority: priority || "Medium",
            category: category || "General",
            description: description || "",
            completed: completed ?? false
        };

        const result = await tasksCollection.insertOne(newTask);

        res.status(201).json({
            message: "Task added successfully!",
            task: {
                id: result.insertedId.toString(),
                ...newTask
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to create task" });
    }
});

// PUT - Update Existing Task
app.put("/tasks/:id", async (req, res) => {
    try {
        const taskId = getTaskId(req, res);
        if (!taskId) return;

        const body = req.body || {};
        const allowedFields = [
            "name", "priority", "category", "description", "completed"
        ];

        const providedFields = Object.keys(body);

        if (providedFields.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one field to update"
            });
        }

        const invalidField = providedFields.find(
            field => !allowedFields.includes(field)
        );

        if (invalidField) {
            return res.status(400).json({
                message: `Invalid field: ${invalidField}`
            });
        }

        const { name, priority, category, description, completed } = body;

        if (name !== undefined &&
            (typeof name !== "string" || !name.trim())) {
            return res.status(400).json({ message: "Task name cannot be empty" });
        }

        if (priority !== undefined && typeof priority !== "string") {
            return res.status(400).json({ message: "Priority must be a string" });
        }

        if (category !== undefined && typeof category !== "string") {
            return res.status(400).json({ message: "Category must be a string" });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({ message: "Description must be a string" });
        }

        if (completed !== undefined && typeof completed !== "boolean") {
            return res.status(400).json({ message: "Completed must be true or false" });
        }

        const updateData = {};

        if (name !== undefined) updateData.name = name.trim();
        if (priority !== undefined) updateData.priority = priority;
        if (category !== undefined) updateData.category = category;
        if (description !== undefined) updateData.description = description;
        if (completed !== undefined) updateData.completed = completed;

        const result = await tasksCollection.updateOne(
            { _id: taskId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        const updatedTask = await tasksCollection.findOne({ _id: taskId });

        res.status(200).json({
            message: "Task updated successfully!",
            task: formatTask(updatedTask)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to update task" });
    }
});

// DELETE - Remove Task
app.delete("/tasks/:id", async (req, res) => {
    try {
        const taskId = getTaskId(req, res);
        if (!taskId) return;

        const deletedTask = await tasksCollection.findOne({ _id: taskId });

        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        await tasksCollection.deleteOne({ _id: taskId });

        res.status(200).json({
            message: "Task deleted successfully!",
            task: formatTask(deletedTask)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to delete task" });
    }
});

// Unknown Route Handler
app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// Error Handler
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON format" });
    }

    console.error(err);
    res.status(500).json({ message: "Internal Server Error" });
});

// Start Server After MongoDB Connection
async function run() {
    try {
        await client.connect();

        const db = client.db("TaskFlow");
        tasksCollection = db.collection("tasks");

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("MongoDB Connection Failed:", error);
    }
}

run();
