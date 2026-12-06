
const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const sortFilter = document.getElementById("sortFilter");

let tasks = [];
let currentFilter = "all";
let currentCategory = null;
let editingTaskId = null;
let draggedTaskId = null;

const STORAGE_KEY = "taskflow_tasks";

// Load saved tasks
try {
    const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    tasks = savedTasks.map(task => ({
        id: task.id || createId(),
        title: task.title || "Untitled Task",
        category: task.category || "Work",
        priority: task.priority || "Medium",
        dueDate: task.dueDate || "",
        completed: Boolean(task.completed),
        createdAt: task.createdAt || Date.now()
    }));
} catch (error) {
    console.error("Could not load tasks:", error);
    tasks = [];
}

function createId() {
    return window.crypto?.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString() + Math.random().toString(16).slice(2);
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        alert("Unable to save tasks in browser storage.");
    }
}

function updateDate() {
    document.getElementById("todayDate").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const active = total - completed;
    const productivity = total ? Math.round((completed / total) * 100) : 0;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("activeTasks").textContent = active;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("productivity").textContent = productivity + "%";
}

function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(task.dueDate + "T00:00:00");
    return !isNaN(due.getTime()) && due < today;
}

function renderTasks() {
    taskList.innerHTML = "";

    let filteredTasks = [...tasks];

    if (currentFilter === "active") {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    } else if (currentFilter === "completed") {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }

    if (currentCategory) {
        filteredTasks = filteredTasks.filter(
            task => task.category === currentCategory
        );
    }

    const searchText = searchInput.value.trim().toLowerCase();

    if (searchText) {
        filteredTasks = filteredTasks.filter(task =>
            task.title.toLowerCase().includes(searchText) ||
            task.category.toLowerCase().includes(searchText)
        );
    }

    if (sortFilter.value === "newest") {
        filteredTasks.sort((a, b) => b.createdAt - a.createdAt);
    } else if (sortFilter.value === "oldest") {
        filteredTasks.sort((a, b) => a.createdAt - b.createdAt);
    } else if (sortFilter.value === "priority") {
        const priorityOrder = { High: 3, Medium: 2, Low: 1 };
        filteredTasks.sort(
            (a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]
        );
    } else if (sortFilter.value === "date") {
        filteredTasks.sort((a, b) =>
            (a.dueDate || "9999-12-31").localeCompare(
                b.dueDate || "9999-12-31"
            )
        );
    }

    emptyState.style.display = filteredTasks.length ? "none" : "block";

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card" + (task.completed ? " completed" : "");
        card.draggable = true;
        card.dataset.id = task.id;

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const category = document.createElement("span");
        category.textContent = task.category;
        category.className = "category-" + task.category.toLowerCase();

        const priority = document.createElement("span");
        priority.textContent = task.priority + " Priority";
        priority.className = "priority-" + task.priority.toLowerCase();

        meta.append(category, priority);

        if (task.dueDate) {
            const due = document.createElement("span");
            due.textContent = "Due: " + task.dueDate;
            meta.appendChild(due);
        }

        if (isOverdue(task)) {
            const overdue = document.createElement("span");
            overdue.textContent = "Overdue";
            overdue.className = "overdue";
            meta.appendChild(overdue);
        }

        info.append(title, meta);

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-check";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", "Mark task completed");

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.className = "action-btn";
        editButton.textContent = "Edit";
        editButton.dataset.action = "edit";

        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.action = "delete";

        actions.append(editButton, deleteButton);
        card.append(checkbox, info, actions);
        taskList.appendChild(card);
    });

    updateStats();
}

// Add task
taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();

    if (!title) {
        alert("Please enter a task title.");
        return;
    }

    tasks.unshift({
        id: createId(),
        title,
        category: document.getElementById("taskCategory").value,
        priority: document.getElementById("taskPriority").value,
        dueDate: document.getElementById("taskDate").value,
        completed: false,
        createdAt: Date.now()
    });

    saveTasks();
    taskForm.reset();
    document.getElementById("taskPriority").value = "Medium";
    renderTasks();
});

// Task checkbox, edit and delete
taskList.addEventListener("change", function(event) {
    if (!event.target.classList.contains("task-check")) return;

    const card = event.target.closest(".task-card");
    const task = tasks.find(item => item.id === card.dataset.id);

    if (task) {
        task.completed = event.target.checked;
        saveTasks();
        renderTasks();
    }
});

taskList.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".task-card");
    const task = tasks.find(item => item.id === card.dataset.id);

    if (!task) return;

    if (button.dataset.action === "delete") {
        if (confirm("Are you sure you want to delete this task?")) {
            tasks = tasks.filter(item => item.id !== task.id);
            saveTasks();
            renderTasks();
        }
    }

    if (button.dataset.action === "edit") {
        openEditModal(task);
    }
});

// Edit modal
const editModal = document.getElementById("editModal");

function openEditModal(task) {
    editingTaskId = task.id;

    document.getElementById("editTitle").value = task.title;
    document.getElementById("editCategory").value = task.category;
    document.getElementById("editPriority").value = task.priority;
    document.getElementById("editDate").value = task.dueDate;

    editModal.classList.add("show");
}

function closeEditModal() {
    editModal.classList.remove("show");
    editingTaskId = null;
}

document.getElementById("editForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const task = tasks.find(item => item.id === editingTaskId);
    if (!task) return;

    const newTitle = document.getElementById("editTitle").value.trim();

    if (!newTitle) {
        alert("Task title cannot be empty.");
        return;
    }

    task.title = newTitle;
    task.category = document.getElementById("editCategory").value;
    task.priority = document.getElementById("editPriority").value;
    task.dueDate = document.getElementById("editDate").value;

    saveTasks();
    closeEditModal();
    renderTasks();
});

document.getElementById("closeModal").addEventListener("click", closeEditModal);
document.getElementById("cancelEdit").addEventListener("click", closeEditModal);

editModal.addEventListener("click", function(event) {
    if (event.target === editModal) closeEditModal();
});

// Search and sorting
searchInput.addEventListener("input", renderTasks);
sortFilter.addEventListener("change", renderTasks);

// Sidebar filters
document.querySelectorAll(".nav-link[data-filter]").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();

        currentFilter = this.dataset.filter;
        currentCategory = null;

        setActiveLink(this);
        document.getElementById("listTitle").textContent =
            this.textContent.trim();

        renderTasks();
    });
});

// Category filters
document.querySelectorAll(".category-link").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();

        currentCategory = this.dataset.category;
        currentFilter = "all";

        setActiveLink(this);
        document.getElementById("listTitle").textContent =
            currentCategory + " Tasks";

        renderTasks();
    });
});

function setActiveLink(selectedLink) {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    selectedLink.classList.add("active");
}

// Drag and drop
taskList.addEventListener("dragstart", function(event) {
    const card = event.target.closest(".task-card");
    if (!card) return;

    draggedTaskId = card.dataset.id;
    card.classList.add("dragging");

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggedTaskId);
});

taskList.addEventListener("dragover", function(event) {
    event.preventDefault();

    const card = event.target.closest(".task-card");
    if (!card || card.dataset.id === draggedTaskId) return;

    document.querySelectorAll(".task-card").forEach(item => {
        item.classList.remove("drag-over");
    });

    card.classList.add("drag-over");
});

taskList.addEventListener("drop", function(event) {
    event.preventDefault();

    const targetCard = event.target.closest(".task-card");
    if (!targetCard || !draggedTaskId) return;

    const fromIndex = tasks.findIndex(task => task.id === draggedTaskId);
    const toIndex = tasks.findIndex(task => task.id === targetCard.dataset.id);

    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;

    const [movedTask] = tasks.splice(fromIndex, 1);
    tasks.splice(toIndex, 0, movedTask);

    saveTasks();
    renderTasks();
});

taskList.addEventListener("dragend", function() {
    draggedTaskId = null;

    document.querySelectorAll(".task-card").forEach(card => {
        card.classList.remove("dragging", "drag-over");
    });
});

// Initial setup
updateDate();
renderTasks();
