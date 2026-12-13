const API_URL = "/api/students";
let students = [];

async function loadStudents() {
    setStatus("Loading students...");

    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(await responseError(response));
        }

        students = await response.json();
        displayStudents();
        setStatus("");
    } catch (error) {
        setStatus(`Could not load students: ${error.message}`);
    }
}

async function addStudent() {
    const nameInput = document.getElementById("name");
    const rollInput = document.getElementById("roll");
    const branchInput = document.getElementById("branch");
    const student = {
        name: nameInput.value.trim(),
        rollNumber: rollInput.value.trim(),
        branch: branchInput.value.trim()
    };

    if (!student.name || !student.rollNumber || !student.branch) {
        setStatus("Please fill all student details.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(student)
        });
        if (!response.ok) {
            throw new Error(await responseError(response));
        }

        nameInput.value = "";
        rollInput.value = "";
        branchInput.value = "";
        setStatus("");
        await loadStudents();
    } catch (error) {
        setStatus(`Could not add student: ${error.message}`);
    }
}

async function deleteStudent(id) {
    try {
        const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        if (!response.ok) {
            throw new Error(await responseError(response));
        }

        await loadStudents();
    } catch (error) {
        setStatus(`Could not delete student: ${error.message}`);
    }
}

function displayStudents(data = students) {
    const list = document.getElementById("studentList");
    list.replaceChildren();

    data.forEach((student) => {
        const row = document.createElement("tr");

        [student.name, student.rollNumber, student.branch].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const action = document.createElement("td");
        const button = document.createElement("button");
        button.textContent = "Delete";
        button.addEventListener("click", () => deleteStudent(student.id));
        action.appendChild(button);
        row.appendChild(action);
        list.appendChild(row);
    });

    document.getElementById("studentCount").textContent = students.length;
}

function searchStudent() {
    const value = document.getElementById("search").value.toLowerCase();
    const filtered = students.filter((student) =>
        [student.name, student.rollNumber, student.branch]
            .some((field) => field.toLowerCase().includes(value))
    );

    displayStudents(filtered);
}

function setStatus(message) {
    document.getElementById("studentStatus").textContent = message;
}

document.getElementById("addStudentButton").addEventListener("click", addStudent);
document.getElementById("search").addEventListener("input", searchStudent);

async function responseError(response) {
    const body = await response.text();
    if (!body) {
        return `Request failed (${response.status})`;
    }

    try {
        const error = JSON.parse(body);
        return error.message || `Request failed (${response.status})`;
    } catch {
        return body;
    }
}

loadStudents();
