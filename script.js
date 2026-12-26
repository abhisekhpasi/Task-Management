
const API_URL = "http://localhost:3000/tasks";

// Select HTML Elements
const taskForm = document.querySelector("#add-task form");
const taskInput = document.getElementById("task");
const priorityInputs = document.querySelectorAll('input[name="priority"]');
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");

const taskList = document.querySelector("#my-tasks ul");
const tableBody = document.querySelector("#task-summary table tbody");

// Fetch Tasks from MongoDB
async function getTasks() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to fetch tasks");
        }

        const tasks = await response.json();
        displayTasks(tasks);

    } catch (error) {
        console.error(error);
        alert("Unable to load tasks. Check your backend server.");
    }
}

// Display Tasks
function displayTasks(tasks) {
    taskList.innerHTML = "";
    tableBody.innerHTML = "";

    tasks.forEach(task => {

        // Create List Item
        const li = document.createElement("li");

        // Checkbox
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        // Task Name
        const taskName = document.createElement("span");
        taskName.textContent = task.name;

        if (task.completed) {
            taskName.style.textDecoration = "line-through";
        }

        // Task Details
        const details = document.createElement("p");
        details.textContent =
            "Priority: " + task.priority +
            " | Category: " + task.category;

        // Description
        const description = document.createElement("p");
        description.textContent = task.description || "";

        // Delete Button
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        // Update Task Status
        checkbox.addEventListener("change", async () => {
            try {
                const response = await fetch(`${API_URL}/${task.id}`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        completed: checkbox.checked
                    })
                });

                if (!response.ok) {
                    throw new Error("Failed to update task");
                }

                getTasks();

            } catch (error) {
                console.error(error);
                alert("Unable to update task.");
                getTasks();
            }
        });

        // Delete Task
        deleteButton.addEventListener("click", async () => {
            try {
                const response = await fetch(`${API_URL}/${task.id}`, {
                    method: "DELETE"
                });

                if (!response.ok) {
                    throw new Error("Failed to delete task");
                }

                getTasks();

            } catch (error) {
                console.error(error);
                alert("Unable to delete task.");
            }
        });

        // Add Elements to List
        li.appendChild(checkbox);
        li.appendChild(taskName);
        li.appendChild(details);
        li.appendChild(description);
        li.appendChild(deleteButton);

        taskList.appendChild(li);

        // Summary Table
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = task.name;

        const priorityCell = document.createElement("td");
        priorityCell.textContent = task.priority;

        const statusCell = document.createElement("td");
        statusCell.textContent =
            task.completed ? "Completed" : "Pending";

        row.appendChild(nameCell);
        row.appendChild(priorityCell);
        row.appendChild(statusCell);

        tableBody.appendChild(row);
    });
}

// Add New Task
taskForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const taskName = taskInput.value.trim();

    if (taskName === "") {
        alert("Please enter a task!");
        return;
    }

    // Get Selected Priority
    let selectedPriority = "Medium";

    for (let i = 0; i < priorityInputs.length; i++) {
        if (priorityInputs[i].checked) {
            selectedPriority = priorityInputs[i].value;
        }
    }

    // New Task Object
    const newTask = {
        name: taskName,
        priority: selectedPriority,
        category: categoryInput.value,
        description: descriptionInput.value,
        completed: false
    };

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newTask)
        });

        if (!response.ok) {
            throw new Error("Failed to add task");
        }

        taskForm.reset();

        await getTasks();

        alert("Task added successfully!");

    } catch (error) {
        console.error(error);
        alert("Unable to add task. Check your backend server.");
    }
});

// Load Tasks When Page Opens
getTasks();
