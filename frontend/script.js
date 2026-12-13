const API_URL = "/api/students";
const DEMO_SESSION_KEY = "unisphere-demo-session";
const THEME_STORAGE_KEY = "unisphere-theme";
let students = [];
let studentRequestPending = false;
let studentsLoaded = false;

const homeView = document.getElementById("home-view");
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const loginForm = document.getElementById("loginForm");
const loaderOverlay = document.getElementById("loaderOverlay");
const loaderCard = loaderOverlay.querySelector(".loader-card");
const aiLoader = loaderOverlay.querySelector(".ai-loader");
const hamsterLoader = loaderOverlay.querySelector(".hamster-loader");
const loaderMessage = document.getElementById("loaderMessage");

function setTheme(theme) {
    const isLight = theme === "light";
    document.documentElement.dataset.theme = isLight ? "light" : "dark";
    document.body.dataset.theme = isLight ? "light" : "dark";
    document.querySelector('meta[name="theme-color"]').content = isLight ? "#f3fbfc" : "#020506";

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
        button.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} mode`);
        button.setAttribute("aria-pressed", String(isLight));
        button.querySelector(".theme-toggle__icon").textContent = isLight ? "☾" : "☀";
        button.querySelector(".theme-toggle__label").textContent = isLight ? "Dark mode" : "Light mode";
    });
}

function initializeThemeToggle() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    setTheme(savedTheme === "light" ? "light" : "dark");

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
        button.addEventListener("click", () => {
            const theme = document.body.dataset.theme === "dark" ? "light" : "dark";
            localStorage.setItem(THEME_STORAGE_KEY, theme);
            setTheme(theme);
        });
    });
}

function showLoader(isVisible, variant = "ai", message = "Connecting your campus view") {
    loaderOverlay.hidden = !isVisible;
    loaderOverlay.setAttribute("aria-hidden", String(!isVisible));
    aiLoader.hidden = !isVisible || variant !== "ai";
    hamsterLoader.hidden = !isVisible || variant !== "hamster";
    if (isVisible) {
        loaderMessage.textContent = message;
        loaderCard.setAttribute("aria-label", message);
    }
}

function setStatus(message) {
    document.getElementById("studentStatus").textContent = message;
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
        button.className = "delete-button";
        button.type = "button";
        button.textContent = "Delete";
        button.setAttribute("aria-label", `Delete ${student.name}`);
        button.addEventListener("click", () => deleteStudent(student.id, button));
        action.appendChild(button);
        row.appendChild(action);
        list.appendChild(row);
    });

    document.getElementById("studentCount").textContent = students.length;
    document.getElementById("studentCountLabel").textContent = students.length;
    const emptyState = document.getElementById("emptyState");
    emptyState.textContent = students.length === 0
        ? "No student records yet. Add a student to get started."
        : "No students match your search yet.";
    emptyState.hidden = data.length > 0;
}

async function loadStudents({ variant = "ai", manageLoader = true } = {}) {
    if (studentRequestPending) {
        return;
    }

    studentRequestPending = true;
    if (manageLoader) {
        showLoader(true, variant);
    }
    setStatus("");

    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(await responseError(response));
        }

        students = await response.json();
        studentsLoaded = true;
        displayStudents();
    } catch (error) {
        setStatus(`Could not load students: ${error.message}`);
    } finally {
        studentRequestPending = false;
        if (manageLoader) {
            showLoader(false);
        }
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

    const addButton = document.getElementById("addStudentButton");
    addButton.disabled = true;
    showLoader(true, "hamster", "Saving your student record");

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
        await loadStudents({ manageLoader: false });
    } catch (error) {
        setStatus(`Could not add student: ${error.message}`);
    } finally {
        addButton.disabled = false;
        showLoader(false);
    }
}

async function deleteStudent(id, button) {
    button.disabled = true;
    showLoader(true, "hamster", "Removing the student record");

    try {
        const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        if (!response.ok) {
            throw new Error(await responseError(response));
        }

        await loadStudents({ manageLoader: false });
    } catch (error) {
        setStatus(`Could not delete student: ${error.message}`);
    } finally {
        if (button.isConnected) {
            button.disabled = false;
        }
        showLoader(false);
    }
}

function searchStudent() {
    const value = document.getElementById("search").value.toLowerCase();
    const filtered = students.filter((student) =>
        [student.name, student.rollNumber, student.branch]
            .some((field) => field.toLowerCase().includes(value))
    );

    displayStudents(filtered);
}

async function responseError(response) {
    const body = await response.text();
    const fallback = `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""})`;
    if (!body) {
        return fallback;
    }

    if (
        response.headers.get("content-type")?.includes("text/html")
        || /<!doctype html|<html\b/i.test(body)
    ) {
        return `${fallback}. Verify that /api is proxied to the Spring backend.`;
    }

    try {
        const error = JSON.parse(body);
        return error.message || error.detail || error.title || fallback;
    } catch {
        return body.length <= 300 ? body : fallback;
    }
}

function initializePointerInteractions() {
    if (!window.matchMedia("(pointer: fine)").matches) {
        return;
    }

    const root = document.documentElement;
    const targets = document.querySelectorAll(
        ".feature-card, .auth-card, .dashboard-welcome, .stat-card, .course-card"
    );
    let pointerX = 0;
    let pointerY = 0;
    let animationFrame = 0;

    window.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
            return;
        }

        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!animationFrame) {
            animationFrame = window.requestAnimationFrame(() => {
                root.style.setProperty("--pointer-x", `${pointerX}px`);
                root.style.setProperty("--pointer-y", `${pointerY}px`);
                document.body.classList.add("has-pointer-light");
                animationFrame = 0;
            });
        }
    });

    document.addEventListener("pointerout", (event) => {
        if (!event.relatedTarget) {
            document.body.classList.remove("has-pointer-light");
        }
    });

    window.addEventListener("blur", () => {
        document.body.classList.remove("has-pointer-light");
    });

    targets.forEach((target) => {
        target.classList.add("pointer-tilt");
        target.addEventListener("pointermove", (event) => {
            if (event.pointerType === "touch") {
                return;
            }

            const bounds = target.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width;
            const y = (event.clientY - bounds.top) / bounds.height;
            target.style.setProperty("--pointer-tilt-x", `${(x - 0.5) * 5}deg`);
            target.style.setProperty("--pointer-tilt-y", `${(0.5 - y) * 5}deg`);
        });
        target.addEventListener("pointerleave", () => {
            target.style.setProperty("--pointer-tilt-x", "0deg");
            target.style.setProperty("--pointer-tilt-y", "0deg");
        });
    });
}

function initializeFluidSimulation() {
    const canvas = document.getElementById("fluidCanvas");
    const container = canvas.closest(".hero-art");
    const context = canvas.getContext("2d");
    if (!context) {
        return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0.5, y: 0.5, active: false };
    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let isVisible = false;

    function resizeCanvas() {
        const bounds = container.getBoundingClientRect();
        if (!bounds.width || !bounds.height) {
            return;
        }

        const scale = Math.min(window.devicePixelRatio || 1, 2);
        width = bounds.width;
        height = bounds.height;
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function drawFluid(timestamp) {
        animationFrame = 0;
        if (!width || !height) {
            resizeCanvas();
        }
        context.clearRect(0, 0, width, height);

        const time = timestamp * 0.00016;
        const colors = [
            "rgba(0, 12, 137, 0.24)",
            "rgba(50, 89, 209, 0.27)",
            "rgba(96, 157, 246, 0.32)",
            "rgba(238, 117, 137, 0.16)"
        ];

        context.globalCompositeOperation = "multiply";
        colors.forEach((color, index) => {
            const phase = index * 1.57;
            const orbit = 0.19 + index * 0.025;
            const x = width * (
                pointer.active && index === 2
                    ? pointer.x
                    : 0.5 + Math.sin(time + phase) * orbit
            );
            const y = height * (
                pointer.active && index === 2
                    ? pointer.y
                    : 0.5 + Math.cos(time * 0.82 + phase) * 0.2
            );
            const radius = Math.min(width, height) * (0.31 + index * 0.025);
            const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
            gradient.addColorStop(0, color);
            gradient.addColorStop(0.52, color.replace(/[\d.]+\)$/, "0.1)"));
            gradient.addColorStop(1, "rgba(243, 251, 252, 0)");
            context.fillStyle = gradient;
            context.beginPath();
            context.ellipse(x, y, radius, radius * 0.72, phase, 0, Math.PI * 2);
            context.fill();
        });

        context.globalCompositeOperation = "source-over";
        context.lineCap = "round";
        for (let index = 0; index < 3; index += 1) {
            const phase = index * 1.9;
            const drift = Math.sin(time * 0.74 + phase) * height * 0.14;
            const startY = height * (0.36 + index * 0.12) + drift;
            const ribbon = context.createLinearGradient(0, startY, width, startY + drift);
            ribbon.addColorStop(0, "rgba(50, 89, 209, 0)");
            ribbon.addColorStop(0.35, "rgba(96, 157, 246, 0.24)");
            ribbon.addColorStop(0.72, "rgba(162, 212, 246, 0.27)");
            ribbon.addColorStop(1, "rgba(232, 107, 128, 0)");
            context.strokeStyle = ribbon;
            context.lineWidth = 25 - index * 5;
            context.globalAlpha = 0.7;
            context.shadowColor = "rgba(96, 157, 246, 0.18)";
            context.shadowBlur = 18;
            context.beginPath();
            context.moveTo(-width * 0.08, startY);
            context.bezierCurveTo(
                width * 0.28,
                startY - height * (0.3 + Math.sin(time + phase) * 0.08),
                width * 0.64,
                startY + height * (0.32 + Math.cos(time * 0.9 + phase) * 0.07),
                width * 1.08,
                startY - drift * 0.45
            );
            context.stroke();
        }
        context.globalAlpha = 1;
        context.shadowBlur = 0;

        if (isVisible && !reducedMotion) {
            animationFrame = window.requestAnimationFrame(drawFluid);
        }
    }

    function updateVisibility(isIntersecting) {
        isVisible = isIntersecting;
        if (!isVisible) {
            if (animationFrame) {
                window.cancelAnimationFrame(animationFrame);
                animationFrame = 0;
            }
            return;
        }

        resizeCanvas();
        if (reducedMotion) {
            drawFluid(0);
        } else if (!animationFrame) {
            animationFrame = window.requestAnimationFrame(drawFluid);
        }
    }

    container.addEventListener("pointermove", (event) => {
        const bounds = container.getBoundingClientRect();
        pointer.x = (event.clientX - bounds.left) / bounds.width;
        pointer.y = (event.clientY - bounds.top) / bounds.height;
        pointer.active = true;
    });
    container.addEventListener("pointerleave", () => {
        pointer.active = false;
    });

    if ("ResizeObserver" in window) {
        new ResizeObserver(resizeCanvas).observe(container);
    } else {
        window.addEventListener("resize", resizeCanvas);
    }

    if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
            updateVisibility(entries[0].isIntersecting);
        }).observe(container);
    } else {
        updateVisibility(true);
    }
}

function renderRoute() {
    const [requestedRoute, section] = window.location.hash.slice(1).split("/");
    const route = ["login", "dashboard"].includes(requestedRoute) ? requestedRoute : "home";

    if (route === "dashboard" && sessionStorage.getItem(DEMO_SESSION_KEY) !== "active") {
        window.location.hash = "login";
        return;
    }

    homeView.hidden = route !== "home";
    loginView.hidden = route !== "login";
    dashboardView.hidden = route !== "dashboard";

    if (route !== "dashboard") {
        return;
    }

    const pages = {
        overview: {
            title: "Good morning, team",
            eyebrow: "CAMPUS OVERVIEW",
            subtitle: "A little more clarity for everything happening on campus."
        },
        students: {
            title: "Students",
            eyebrow: "STUDENT DIRECTORY",
            subtitle: "Search, add, and remove student records."
        },
        courses: {
            title: "Courses",
            eyebrow: "ACADEMIC LEARNING",
            subtitle: "Browse this term’s featured learning paths."
        },
        faculty: {
            title: "Faculty",
            eyebrow: "CAMPUS PEOPLE",
            subtitle: "A quick view of faculty and departments."
        },
        attendance: {
            title: "Attendance",
            eyebrow: "CAMPUS PULSE",
            subtitle: "A sample snapshot of today’s campus activity."
        }
    };
    const pageKey = Object.hasOwn(pages, section) ? section : "overview";
    const page = pages[pageKey];
    const isOverview = pageKey === "overview";
    document.getElementById("dashboardPageTitle").textContent = page.title;
    document.getElementById("dashboardPageEyebrow").textContent = page.eyebrow;
    document.getElementById("dashboardPageSubtitle").textContent = page.subtitle;
    document.querySelectorAll("[data-dashboard-overview]").forEach((element) => {
        element.hidden = !isOverview;
    });
    document.querySelectorAll(".dashboard-panel").forEach((panel) => {
        panel.hidden = !isOverview && panel.id !== pageKey;
    });

    const activeHash = isOverview ? "#dashboard" : `#dashboard/${pageKey}`;
    document.querySelectorAll(".sidebar-link").forEach((link) => {
        const isActive = link.getAttribute("href") === activeHash;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (!studentsLoaded && (isOverview || pageKey === "students")) {
        loadStudents();
    }
}

loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sessionStorage.setItem(DEMO_SESSION_KEY, "active");
    window.location.hash = "dashboard";
});

document.getElementById("signOutButton").addEventListener("click", () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    window.location.hash = "home";
});

document.getElementById("addStudentButton").addEventListener("click", addStudent);
document.getElementById("search").addEventListener("input", searchStudent);
window.addEventListener("hashchange", renderRoute);

initializeThemeToggle();
initializePointerInteractions();
initializeFluidSimulation();
renderRoute();
