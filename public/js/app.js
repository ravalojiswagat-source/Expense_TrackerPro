const token = localStorage.getItem("token");
const storedUser = JSON.parse(localStorage.getItem("user") || "null");
const page = document.body.dataset.page;
const categories = ["Food", "Travel", "Accommodation", "Shopping", "Fuel", "Entertainment", "Medical", "Groceries", "Bills", "Other"];
const payments = ["Cash", "UPI", "Debit Card", "Credit Card", "Net Banking"];
const categoryShort = { Food: "FD", Travel: "TR", Accommodation: "AC", Shopping: "SH", Fuel: "FL", Entertainment: "EN", Medical: "MD", Groceries: "GR", Bills: "BL", Other: "OT" };
const palette = ["#2563eb", "#14b8a6", "#f59e0b", "#ef4444", "#8b5cf6", "#22c55e", "#0ea5e9", "#e11d48", "#64748b", "#84cc16"];
let trips = [];
let expenses = [];
let summary = null;
let currentTripId = new URLSearchParams(location.search).get("id") || localStorage.getItem("tripId");

if (!token) window.location.href = "index.html";

const money = (value) => "Rs " + Math.round(Number(value || 0)).toLocaleString("en-IN");
const dateText = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Open ended";
const dateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";
const byId = (id) => document.getElementById(id);
const authHeaders = () => ({ Authorization: "Bearer " + token });

function toast(message, type = "success") {
    const root = byId("toastRoot");
    if (!root) return;
    const item = document.createElement("div");
    item.className = "toast " + type;
    item.textContent = message;
    root.appendChild(item);
    setTimeout(() => item.remove(), 3000);
}

function logout() {
    localStorage.clear();
    window.location.href = "index.html";
}

document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (action?.dataset.action === "logout") logout();
    const sectionButton = event.target.closest("[data-section], [data-section-jump]");
    if (sectionButton) showSection(sectionButton.dataset.section || sectionButton.dataset.sectionJump);
    if (event.target.closest("[data-open-trip-modal]")) openTripModal();
    if (event.target.closest("[data-open-expense-modal]")) openExpenseModal();
});

function showSection(sectionId) {
    document.querySelectorAll(".page-section").forEach((section) => section.classList.toggle("active", section.id === sectionId));
    document.querySelectorAll("[data-section]").forEach((link) => link.classList.toggle("active", link.dataset.section === sectionId));
}

async function apiJson(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!data.success) throw new Error(data.message || "Request failed");
    return data;
}

async function loadAll() {
    try {
        const [tripData, expenseData] = await Promise.all([
            apiJson(GET_ALL_TRIPS_API, { headers: authHeaders() }),
            apiJson(GET_ALL_EXPENSES_API, { headers: authHeaders() })
        ]);
        trips = tripData.data || [];
        expenses = expenseData.data || [];
        try {
            summary = (await apiJson(DASHBOARD_SUMMARY_API, { headers: authHeaders() })).data;
        } catch (error) {
            summary = buildLocalSummary();
        }
        renderUser();
        populateFilters();
        if (page === "dashboard") renderDashboard();
        if (page === "trip") renderTripPage();
        if (page === "profile") renderProfile();
    } catch (error) {
        toast(error.message || "Could not load data", "error");
    }
}

function buildLocalSummary() {
    const totalAmount = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
    const categoryTotals = {};
    const dayTotals = {};
    const paymentTotals = {};
    expenses.forEach((expense) => {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + Number(expense.amount || 0);
        paymentTotals[expense.paymentMode] = (paymentTotals[expense.paymentMode] || 0) + 1;
        const day = dateInput(expense.expenseDate);
        dayTotals[day] = (dayTotals[day] || 0) + Number(expense.amount || 0);
    });
    const topKey = (items) => Object.entries(items).sort((a, b) => b[1] - a[1])[0]?.[0] || "None";
    return { totalTrips: trips.length, totalExpenses: expenses.length, totalAmount, averagePerTrip: trips.length ? totalAmount / trips.length : 0, categoryTotals, dayTotals, mostUsedCategory: topKey(categoryTotals), mostUsedPaymentMode: topKey(paymentTotals), recentTrips: trips.slice(0, 5), recentExpenses: expenses.slice(0, 6), highestExpense: expenses.slice().sort((a, b) => b.amount - a.amount)[0], lowestExpense: expenses.slice().sort((a, b) => a.amount - b.amount)[0] };
}

function renderUser() {
    const user = storedUser || {};
    document.querySelectorAll("#welcomeName").forEach((item) => item.textContent = user.fullName || "User");
    document.querySelectorAll("#profileInitial").forEach((item) => item.textContent = (user.fullName || "U").slice(0, 1).toUpperCase());
}

function renderDashboard() {
    byId("totalTrips").textContent = summary.totalTrips || 0;
    byId("totalExpenses").textContent = summary.totalExpenses || 0;
    byId("totalAmount").textContent = money(summary.totalAmount);
    byId("averagePerTrip").textContent = money(summary.averagePerTrip);
    renderTrips();
    renderExpenses();
    renderCompact("recentTrips", summary.recentTrips || [], (trip) => trip.name, (trip) => money(trip.totalExpense));
    renderCompact("recentExpenses", summary.recentExpenses || [], (expense) => expense.title, (expense) => money(expense.amount));
    drawPie("categoryChart", summary.categoryTotals || {});
    drawBars("dayChart", summary.dayTotals || {});
    drawLine("trendChart", summary.dayTotals || {});
    setupLiveFilters();
    if (location.hash === "#trips") showSection("tripsSection");
}

function renderCompact(id, rows, titleFn, valueFn) {
    const root = byId(id);
    if (!root) return;
    root.innerHTML = rows.length ? rows.map((row) => '<div class="compact-item"><span>' + titleFn(row) + '</span><strong>' + valueFn(row) + '</strong></div>').join("") : emptyState("Nothing here yet", "Create a trip or expense to fill this space.");
}

function sortTrips(rows) {
    const sort = byId("tripSort")?.value || "newest";
    return rows.slice().sort((a, b) => sort === "oldest" ? new Date(a.createdAt) - new Date(b.createdAt) : sort === "highest" ? b.totalExpense - a.totalExpense : sort === "lowest" ? a.totalExpense - b.totalExpense : new Date(b.createdAt) - new Date(a.createdAt));
}

function renderTrips() {
    const root = byId("tripContainer");
    if (!root) return;
    const query = (byId("tripSearch")?.value || byId("globalSearch")?.value || "").toLowerCase();
    const rows = sortTrips(trips.filter((trip) => trip.name.toLowerCase().includes(query)));
    root.innerHTML = rows.length ? rows.map((trip) => '<article class="trip-card"><h3>' + escapeHtml(trip.name) + '</h3><div class="trip-meta"><span class="chip">' + dateText(trip.startDate) + ' - ' + dateText(trip.endDate) + '</span><span class="chip">' + money(trip.totalExpense) + '</span><span class="chip">' + expenseCountForTrip(trip._id) + ' entries</span></div><div class="trip-actions"><button class="primary-btn" onclick="openTrip(\'' + trip._id + '\')">Open</button><button class="ghost-btn" onclick="openTripModal(\'' + trip._id + '\')">Edit</button><button class="danger-btn" onclick="deleteTrip(\'' + trip._id + '\')">Delete</button></div></article>').join("") : emptyState("No trips found", "Create a trip to start tracking expenses.");
}

function expenseTripId(expense) {
    return typeof expense.trip === "object" ? expense.trip?._id : expense.trip;
}

function expenseTripName(expense) {
    const id = expenseTripId(expense);
    return (typeof expense.trip === "object" && expense.trip?.name) || trips.find((trip) => trip._id === id)?.name || "Trip";
}

function expenseCountForTrip(id) {
    return expenses.filter((expense) => expenseTripId(expense) === id).length;
}

function filteredExpenses(forTripOnly = false) {
    const query = (byId("expenseSearch")?.value || byId("globalSearch")?.value || "").toLowerCase();
    const tripFilter = byId("filterTrip")?.value || "all";
    const categoryFilter = byId("filterCategory")?.value || "all";
    const paymentFilter = byId("filterPayment")?.value || "all";
    const from = byId("filterFrom")?.value;
    const to = byId("filterTo")?.value;
    const sort = byId("expenseSort")?.value || "newest";
    return expenses.filter((expense) => {
        const text = [expense.title, expense.location, expense.category, expense.paymentMode, expense.notes, expenseTripName(expense)].join(" ").toLowerCase();
        const day = dateInput(expense.expenseDate);
        if (forTripOnly && expenseTripId(expense) !== currentTripId) return false;
        if (!forTripOnly && tripFilter !== "all" && expenseTripId(expense) !== tripFilter) return false;
        if (categoryFilter !== "all" && expense.category !== categoryFilter) return false;
        if (paymentFilter !== "all" && expense.paymentMode !== paymentFilter) return false;
        if (from && day < from) return false;
        if (to && day > to) return false;
        return text.includes(query);
    }).sort((a, b) => sort === "oldest" ? new Date(a.expenseDate) - new Date(b.expenseDate) : sort === "highest" ? b.amount - a.amount : sort === "lowest" ? a.amount - b.amount : new Date(b.expenseDate) - new Date(a.expenseDate));
}

function renderExpenses() {
    const root = byId("expenseContainer");
    if (!root || page === "trip") return;
    const rows = filteredExpenses(false);
    root.innerHTML = rows.length ? rows.map(expenseCard).join("") : emptyState("No expenses found", "Add an expense or adjust your filters.");
}

function renderTripPage() {
    const trip = trips.find((item) => item._id === currentTripId);
    if (!trip) {
        toast("Trip not found", "error");
        return;
    }
    byId("tripName").textContent = trip.name;
    const rows = filteredExpenses(true);
    const total = rows.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
    byId("tripTotal").textContent = money(total);
    byId("expenseCount").textContent = rows.length;
    byId("tripHighest").textContent = money(rows.slice().sort((a, b) => b.amount - a.amount)[0]?.amount || 0);
    const grouped = rows.reduce((groups, expense) => {
        const key = dateText(expense.expenseDate);
        groups[key] = groups[key] || [];
        groups[key].push(expense);
        return groups;
    }, {});
    const root = byId("expenseContainer");
    root.innerHTML = rows.length ? Object.entries(grouped).map(([day, items]) => '<div class="timeline-group"><div class="timeline-date">' + day + '</div>' + items.map(expenseCard).join("") + '</div>').join("") : emptyState("No expenses yet", "Add the first expense for this trip.");
    setupLiveFilters();
}

function expenseCard(expense) {
    const receipt = expense.receiptImage ? '<a href="' + ASSET_URL + '/uploads/receipts/' + expense.receiptImage + '" target="_blank"><img class="receipt" src="' + ASSET_URL + '/uploads/receipts/' + expense.receiptImage + '" alt="Receipt"></a>' : '';
    return '<article class="expense-card"><div class="cat-icon">' + (categoryShort[expense.category] || "EX") + '</div><div><div class="panel-head"><h3>' + escapeHtml(expense.title) + '</h3><strong class="amount">' + money(expense.amount) + '</strong></div><div class="expense-meta"><span class="chip">' + expense.category + '</span><span class="chip">' + expense.paymentMode + '</span><span class="chip">' + dateText(expense.expenseDate) + '</span><span class="chip">' + escapeHtml(expenseTripName(expense)) + '</span></div><p class="muted">' + escapeHtml(expense.location || "No location") + (expense.notes ? ' - ' + escapeHtml(expense.notes) : '') + '</p><div class="expense-actions"><button class="ghost-btn" onclick="openExpenseModal(\'' + expense._id + '\')">Edit</button><button class="danger-btn" onclick="deleteExpense(\'' + expense._id + '\')">Delete</button></div></div>' + receipt + '</article>';
}

function populateFilters() {
    fillSelect("filterTrip", [["all", "All Trips"]].concat(trips.map((trip) => [trip._id, trip.name])));
    fillSelect("filterCategory", [["all", "All Categories"]].concat(categories.map((item) => [item, item])));
    fillSelect("filterPayment", [["all", "All Payment Modes"]].concat(payments.map((item) => [item, item])));
}

function fillSelect(id, items) {
    document.querySelectorAll("#" + id).forEach((select) => {
        const current = select.value;
        select.innerHTML = items.map((item) => '<option value="' + item[0] + '">' + item[1] + '</option>').join("");
        if (items.some((item) => item[0] === current)) select.value = current;
    });
}

function setupLiveFilters() {
    ["globalSearch", "tripSearch", "tripSort", "expenseSearch", "filterTrip", "filterCategory", "filterPayment", "filterFrom", "filterTo", "expenseSort"].forEach((id) => {
        document.querySelectorAll("#" + id).forEach((field) => {
            field.oninput = () => { renderTrips(); page === "trip" ? renderTripPage() : renderExpenses(); };
            field.onchange = field.oninput;
        });
    });
}

function openTrip(id) {
    localStorage.setItem("tripId", id);
    window.location.href = "trip.html?id=" + id;
}

function openModal(title, body, onSubmit) {
    const root = byId("modalRoot");
    root.innerHTML = '<div class="modal-backdrop"><div class="modal-card"><div class="modal-head"><h2>' + title + '</h2><button class="close-btn" type="button" data-close-modal>x</button></div>' + body + '</div></div>';
    root.querySelector("[data-close-modal]").onclick = () => root.innerHTML = "";
    const form = root.querySelector("form");
    if (form) form.onsubmit = async (event) => { event.preventDefault(); await onSubmit(new FormData(form), form); };
}

function closeModal() {
    const root = byId("modalRoot");
    if (root) root.innerHTML = "";
}

function openTripModal(id) {
    const trip = trips.find((item) => item._id === id) || {};
    openModal(id ? "Edit Trip" : "Create Trip", '<form class="form-grid"><label class="full">Trip Name<input name="name" required value="' + escapeAttr(trip.name || "") + '"></label><label>Start Date<input type="date" name="startDate" required value="' + dateInput(trip.startDate) + '"></label><label>End Date<input type="date" name="endDate" value="' + dateInput(trip.endDate) + '"></label><div class="modal-actions full"><button type="button" class="ghost-btn" onclick="closeModal()">Cancel</button><button class="primary-btn" type="submit">Save Trip</button></div></form>', async (formData) => {
        const payload = Object.fromEntries(formData.entries());
        if (!payload.endDate) delete payload.endDate;
        const data = await apiJson(id ? GET_ALL_TRIPS_API + "/" + id : CREATE_TRIP_API, { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify(payload) });
        toast(data.message || "Trip saved");
        closeModal();
        await loadAll();
    });
}

function openExpenseModal(id) {
    const expense = expenses.find((item) => item._id === id) || {};
    const selectedTrip = currentTripId || expenseTripId(expense) || trips[0]?._id || "";
    const tripOptions = trips.map((trip) => '<option value="' + trip._id + '" ' + (trip._id === selectedTrip ? 'selected' : '') + '>' + escapeHtml(trip.name) + '</option>').join("");
    const categoryOptions = categories.map((item) => '<option ' + (expense.category === item ? 'selected' : '') + '>' + item + '</option>').join("");
    const paymentOptions = payments.map((item) => '<option ' + (expense.paymentMode === item ? 'selected' : '') + '>' + item + '</option>').join("");
    openModal(id ? "Edit Expense" : "Add Expense", '<form class="form-grid"><label>Trip<select name="trip" required>' + tripOptions + '</select></label><label>Title<input name="title" required value="' + escapeAttr(expense.title || "") + '"></label><label>Amount<input type="number" min="0" step="0.01" name="amount" required value="' + escapeAttr(expense.amount || "") + '"></label><label>Category<select name="category" required>' + categoryOptions + '</select></label><label>Payment Mode<select name="paymentMode" required>' + paymentOptions + '</select></label><label>Expense Date<input type="date" name="expenseDate" required value="' + dateInput(expense.expenseDate || new Date()) + '"></label><label>Location<input name="location" value="' + escapeAttr(expense.location || "") + '"></label><label>Receipt Image<input type="file" name="receiptImage" accept="image/jpeg,image/jpg,image/png,image/webp"></label><label class="full">Notes<textarea name="notes" rows="3">' + escapeHtml(expense.notes || "") + '</textarea></label><div class="modal-actions full"><button type="button" class="ghost-btn" onclick="closeModal()">Cancel</button><button class="primary-btn" type="submit">Save Expense</button></div></form>', async (formData) => {
        if (!formData.get("receiptImage")?.name) formData.delete("receiptImage");
        const data = await apiJson(id ? GET_ALL_EXPENSES_API + "/" + id : CREATE_EXPENSE_API, { method: id ? "PUT" : "POST", headers: authHeaders(), body: formData });
        toast(data.message || "Expense saved");
        closeModal();
        await loadAll();
    });
}

async function deleteTrip(id) {
    if (!confirm("Delete this trip and all its expenses?")) return;
    const data = await apiJson(GET_ALL_TRIPS_API + "/" + id, { method: "DELETE", headers: authHeaders() });
    toast(data.message || "Trip deleted");
    await loadAll();
}

async function deleteExpense(id) {
    if (!confirm("Delete this expense?")) return;
    const data = await apiJson(GET_ALL_EXPENSES_API + "/" + id, { method: "DELETE", headers: authHeaders() });
    toast(data.message || "Expense deleted");
    await loadAll();
}

async function renderProfile() {
    try {
        const profile = (await apiJson(PROFILE_API, { headers: authHeaders() })).data;
        byId("profileName").textContent = profile.fullName;
        byId("profileEmail").textContent = profile.email;
        byId("joinedDate").textContent = "Joined " + dateText(profile.createdAt);
        byId("profileInitial").textContent = profile.fullName.slice(0, 1).toUpperCase();
    } catch (error) {
        toast(error.message, "error");
    }
    byId("totalTrips").textContent = summary.totalTrips || 0;
    byId("totalExpenses").textContent = summary.totalExpenses || 0;
    byId("totalAmount").textContent = money(summary.totalAmount);
    byId("topCategory").textContent = summary.mostUsedCategory || "None";
}

function drawPie(id, values) {
    const canvas = byId(id);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const entries = Object.entries(values).filter((item) => item[1] > 0);
    chartBase(canvas, ctx);
    if (!entries.length) return drawNoData(ctx, canvas);
    const total = entries.reduce((sum, item) => sum + item[1], 0);
    let start = -Math.PI / 2;
    entries.forEach((item, index) => {
        const angle = (item[1] / total) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(canvas.width / 2, 95); ctx.arc(canvas.width / 2, 95, 70, start, start + angle); ctx.fillStyle = palette[index % palette.length]; ctx.fill(); start += angle;
    });
    ctx.fillStyle = "#334155"; ctx.font = "13px Poppins";
    entries.slice(0, 4).forEach((item, index) => ctx.fillText(item[0] + " " + money(item[1]), 14, 190 + index * 18));
}

function drawBars(id, values) {
    const canvas = byId(id);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const entries = Object.entries(values).sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
    chartBase(canvas, ctx);
    if (!entries.length) return drawNoData(ctx, canvas);
    const max = Math.max(...entries.map((item) => item[1]));
    const width = canvas.width / entries.length - 12;
    entries.forEach((item, index) => {
        const height = max ? (item[1] / max) * 145 : 0;
        const x = index * (width + 12) + 10;
        ctx.fillStyle = palette[index % palette.length]; ctx.fillRect(x, 170 - height, width, height);
        ctx.fillStyle = "#64748b"; ctx.font = "11px Poppins"; ctx.fillText(item[0].slice(5), x, 190);
    });
}

function drawLine(id, values) {
    const canvas = byId(id);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const entries = Object.entries(values).sort((a, b) => a[0].localeCompare(b[0])).slice(-10);
    chartBase(canvas, ctx);
    if (!entries.length) return drawNoData(ctx, canvas);
    const max = Math.max(...entries.map((item) => item[1]));
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3; ctx.beginPath();
    entries.forEach((item, index) => {
        const x = entries.length === 1 ? canvas.width / 2 : 18 + index * ((canvas.width - 36) / (entries.length - 1));
        const y = 170 - (max ? (item[1] / max) * 130 : 0);
        index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
}

function chartBase(canvas, ctx) {
    canvas.width = canvas.clientWidth || canvas.parentElement.clientWidth;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawNoData(ctx, canvas) {
    ctx.fillStyle = "#64748b";
    ctx.font = "14px Poppins";
    ctx.fillText("No data yet", 16, canvas.height / 2);
}

function emptyState(title, text) {
    return '<div class="empty-state"><strong>' + title + '</strong><span>' + text + '</span></div>';
}

function escapeHtml(value) {
    return String(value || "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
}

window.openTrip = openTrip;
window.openTripModal = openTripModal;
window.openExpenseModal = openExpenseModal;
window.deleteTrip = deleteTrip;
window.deleteExpense = deleteExpense;
window.closeModal = closeModal;

loadAll();
