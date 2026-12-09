const $ = (selector) => document.querySelector(selector);

function load(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (e) {
        return fallback;
    }
}
function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

// Use the saved theme
document.documentElement.setAttribute("data-theme", load("theme", "dark"));

// Already logged in? Go to the dashboard
if (load("currentUser", null)) {
    window.location.href = "index.html";
}

/* ---------- Switch between Login and Sign Up ---------- */
function showTab(tab) {
    const isLogin = tab === "login";
    $("#loginForm").hidden = !isLogin;
    $("#signupForm").hidden = isLogin;
    $("#tabLogin").classList.toggle("selected", isLogin);
    $("#tabSignup").classList.toggle("selected", !isLogin);
}
$("#tabLogin").addEventListener("click", function () { showTab("login"); });
$("#tabSignup").addEventListener("click", function () { showTab("signup"); });

/* ---------- Sign up ---------- */
$("#signupForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const error = $("#signupError");

    const name = $("#signupName").value.trim();
    const email = $("#signupEmail").value.trim().toLowerCase();
    const dept = $("#signupDept").value;
    const password = $("#signupPassword").value;
    const confirm = $("#signupConfirm").value;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (name.length < 2) {
        error.textContent = "Please enter your name (at least 2 letters).";
    } else if (!emailPattern.test(email)) {
        error.textContent = "Please enter a valid email address.";
    } else if (dept === "") {
        error.textContent = "Please select your department.";
    } else if (password.length < 6) {
        error.textContent = "Password must be at least 6 characters.";
    } else if (password !== confirm) {
        error.textContent = "Passwords do not match.";
    } else {
        const users = load("users", []);
        const exists = users.some(function (u) { return u.email === email; });

        if (exists) {
            error.textContent = "This email is already registered. Please login.";
            return;
        }

        users.push({ name: name, email: email, dept: dept, password: password });
        save("users", users);
        save("currentUser", { name: name, email: email, dept: dept });
        window.location.href = "index.html";
    }
});

/* ---------- Login ---------- */
$("#loginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const error = $("#loginError");

    const email = $("#loginEmail").value.trim().toLowerCase();
    const password = $("#loginPassword").value;

    if (email === "" || password === "") {
        error.textContent = "Please enter your email and password.";
        return;
    }

    const users = load("users", []);
    const user = users.find(function (u) {
        return u.email === email && u.password === password;
    });

    if (!user) {
        error.textContent = "Wrong email or password.";
        return;
    }

    save("currentUser", { name: user.name, email: user.email, dept: user.dept });
    window.location.href = "index.html";
});