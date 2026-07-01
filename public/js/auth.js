const showMessage = (message, ok) => {
    const target = document.getElementById("message");
    if (!target) return;
    target.style.color = ok ? "#16a34a" : "#dc2626";
    target.innerText = message;
};

const setBusy = (form, busy) => {
    const button = form.querySelector("button[type='submit']");
    if (!button) return;
    button.disabled = busy;
    button.innerText = busy ? "Please wait..." : button.dataset.label;
};

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    const button = loginForm.querySelector("button[type='submit']");
    button.dataset.label = button.innerText;
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        setBusy(loginForm, true);
        try {
            const response = await fetch(LOGIN_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: document.getElementById("email").value.trim(),
                    password: document.getElementById("password").value
                })
            });
            const data = await response.json();
            if (!data.success) throw new Error(data.message || "Login failed");
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.data));
            showMessage("Login successful", true);
            window.location.href = "dashboard.html";
        } catch (error) {
            showMessage(error.message || "Server error", false);
        } finally {
            setBusy(loginForm, false);
        }
    });
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
    const button = registerForm.querySelector("button[type='submit']");
    button.dataset.label = button.innerText;
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        setBusy(registerForm, true);
        try {
            const response = await fetch(REGISTER_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: document.getElementById("fullName").value.trim(),
                    email: document.getElementById("email").value.trim(),
                    password: document.getElementById("password").value
                })
            });
            const data = await response.json();
            if (!data.success) throw new Error(data.message || "Registration failed");
            showMessage("Registration successful", true);
            setTimeout(() => window.location.href = "index.html", 700);
        } catch (error) {
            showMessage(error.message || "Server error", false);
        } finally {
            setBusy(registerForm, false);
        }
    });
}
