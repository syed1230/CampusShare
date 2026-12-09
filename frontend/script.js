/* ---------- Small helpers ---------- */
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

function openModal(id) { $("#" + id).hidden = false; }
function closeModal(id) { $("#" + id).hidden = true; }

document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeModal(btn.dataset.close); });
});

/* ---------- Dark / Light mode ---------- */
const themeBtn = $("#themeToggle");

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
    save("theme", theme);
}
themeBtn.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
});
applyTheme(load("theme", "dark"));
/* ---------- Logged-in user ---------- */
// Later, this will come from the Flask backend.
const currentUser = load("currentUser", null);

if (!currentUser) {
    window.location.href = "login.html"; // not logged in
}

let userName = currentUser ? currentUser.name : null;

$("#userName").textContent = userName || "Student";

$("#logoutBtn").addEventListener("click", function () {
    try { localStorage.removeItem("currentUser"); } catch (e) {}
    window.location.href = "login.html";
});

/* ---------- Page switching (Home / Buy / others) ---------- */
const navLinks = document.querySelectorAll(".sidebar nav a");

function showView(name) {
    const viewId = (name === "home" || name === "buy") ? name : "soon";
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = true; });
    $("#view-" + viewId).hidden = false;

    if (viewId === "soon") {
        $("#soonTitle").textContent = name.charAt(0).toUpperCase() + name.slice(1) + " page: coming soon";
    }
    navLinks.forEach(function (a) {
        a.classList.toggle("active", a.dataset.view === name);
    });
    filterItems();
}
navLinks.forEach(function (a) {
    a.addEventListener("click", function (event) {
        event.preventDefault();
        showView(a.dataset.view);
    });
});

/* ---------- Search (works on the page you are on) ---------- */
const searchForm = $("#searchForm");
const searchInput = $("#searchInput");
const searchMessage = $("#searchMessage");

function filterItems() {
    const text = searchInput.value.trim().toLowerCase();
    const targets = document.querySelectorAll(".view:not([hidden]) [data-name]");
    let found = 0;

    targets.forEach(function (el) {
        if (el.dataset.name.includes(text)) {
            el.classList.remove("hidden");
            found++;
        } else {
            el.classList.add("hidden");
        }
    });

    if (text === "" || targets.length === 0) {
        searchMessage.textContent = "";
    } else if (found === 0) {
        searchMessage.textContent = 'No results for "' + text + '"';
    } else {
        searchMessage.textContent = found + ' result(s) for "' + text + '"';
    }
}
searchInput.addEventListener("input", filterItems);
searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    filterItems();
});

/* ---------- Buy page: products + cart ---------- */
const products = [
    { id: 1, emoji: "📕", name: "DBMS Textbook", price: 250 },
    { id: 2, emoji: "📗", name: "Data Structures Book", price: 300 },
    { id: 3, emoji: "📘", name: "IELTS Book", price: 200 },
    { id: 4, emoji: "📝", name: "DBMS Notes", price: 50 },
    { id: 5, emoji: "🗒️", name: "OS Notes", price: 50 },
    { id: 6, emoji: "🧮", name: "Scientific Calculator", price: 400 },
    { id: 7, emoji: "⌨️", name: "Keyboard", price: 600 },
    { id: 8, emoji: "📊", name: "Library Management Project", price: 500 },
    { id: 9, emoji: "🌐", name: "Web Development Project", price: 450 }
];

let cart = load("cart", []); // [{id, qty}]

function renderProducts() {
    const grid = $("#productGrid");
    grid.innerHTML = "";
    products.forEach(function (p) {
        const card = document.createElement("div");
        card.className = "product";
        card.dataset.name = p.name.toLowerCase();
        card.innerHTML =
            '<div class="emoji">' + p.emoji + '</div>' +
            '<h4>' + p.name + '</h4>' +
            '<div class="price">₹' + p.price + '</div>';
        const btn = document.createElement("button");
        btn.className = "primary-btn";
        btn.textContent = "Add to cart";
        btn.addEventListener("click", function () { addToCart(p.id); });
        card.appendChild(btn);
        grid.appendChild(card);
    });
}

function addToCart(id) {
    const existing = cart.find(function (c) { return c.id === id; });
    if (existing) { existing.qty++; } else { cart.push({ id: id, qty: 1 }); }
    $("#cartMessage").textContent = "";
    saveAndRenderCart();
}

function changeQty(id, change) {
    const entry = cart.find(function (c) { return c.id === id; });
    if (!entry) return;
    entry.qty += change;
    if (entry.qty <= 0) cart = cart.filter(function (c) { return c.id !== id; });
    saveAndRenderCart();
}

function saveAndRenderCart() {
    save("cart", cart);
    renderCart();
}

function renderCart() {
    const box = $("#cartItems");
    box.innerHTML = "";
    let total = 0;
    let count = 0;

    if (cart.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "Your cart is empty.";
        box.appendChild(empty);
    }

    cart.forEach(function (entry) {
        const product = products.find(function (p) { return p.id === entry.id; });
        if (!product) return;
        total += product.price * entry.qty;
        count += entry.qty;

        const row = document.createElement("div");
        row.className = "cart-row";

        const name = document.createElement("span");
        name.className = "name";
        name.textContent = product.name;

        const minus = document.createElement("button");
        minus.className = "qty-btn";
        minus.textContent = "−";
        minus.addEventListener("click", function () { changeQty(entry.id, -1); });

        const qty = document.createElement("span");
        qty.textContent = entry.qty;

        const plus = document.createElement("button");
        plus.className = "qty-btn";
        plus.textContent = "+";
        plus.addEventListener("click", function () { changeQty(entry.id, 1); });

        row.append(name, minus, qty, plus);
        box.appendChild(row);
    });

    $("#cartTotal").textContent = "₹" + total;
    const badge = $("#cartBadge");
    badge.textContent = count;
    badge.hidden = count === 0;
}

$("#checkoutBtn").addEventListener("click", function () {
    $("#cartMessage").textContent = cart.length === 0
        ? "Add something to your cart first."
        : "Checkout will be connected to the backend soon.";
});

renderProducts();
renderCart();

/* ---------- Notes (like Instagram notes) ---------- */
// For now notes are saved in this browser only.
// When Flask + database are ready, they will be shared with everyone.
const NOTE_LIFETIME = 24 * 60 * 60 * 1000; // 24 hours
const typeIcons = { thought: "💭", info: "📢", doubt: "❓" };

let notes = load("notes", null);
if (!notes) {
    const now = Date.now();
    notes = [
        { id: 1, author: "Ravi", type: "doubt", text: "Anyone has DBMS unit 3 notes?", time: now - 3600000, replies: [] },
        { id: 2, author: "Sneha", type: "info", text: "Library open till 9 PM today", time: now - 7200000, replies: [] },
        { id: 3, author: "Arjun", type: "thought", text: "Exams are near, stay calm!", time: now - 600000, replies: [] }
    ];
    save("notes", notes);
}

let selectedType = "thought";
let openNoteId = null;

function activeNotes() {
    const now = Date.now();
    return notes.filter(function (n) { return now - n.time < NOTE_LIFETIME; });
}

function avatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return "hsl(" + (Math.abs(hash) % 360) + ", 55%, 50%)";
}

function timeAgo(time) {
    const minutes = Math.floor((Date.now() - time) / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + " min ago";
    return Math.floor(minutes / 60) + " hr ago";
}

function makeNoteItem(author, bubbleText, isAdd, onClick) {
    const item = document.createElement("div");
    item.className = "note-item";

    const bubble = document.createElement("div");
    bubble.className = "note-bubble" + (isAdd ? " add" : "");
    bubble.textContent = bubbleText;

    const avatar = document.createElement("div");
    avatar.className = "note-avatar";
    avatar.style.background = avatarColor(author);
    avatar.textContent = author.charAt(0).toUpperCase();

    const name = document.createElement("div");
    name.className = "note-name";
    name.textContent = isAdd || author === userName ? "Your note" : author;

    item.append(bubble, avatar, name);
    item.addEventListener("click", onClick);
    return item;
}

function renderNotes() {
    const list = $("#notesList");
    list.innerHTML = "";
    const current = activeNotes();
    const me = userName || "Student";
    const mine = current.find(function (n) { return n.author === me; });

    // Your own note comes first
    if (mine) {
        list.appendChild(makeNoteItem(me, typeIcons[mine.type] + " " + mine.text, false, function () {
            openThread(mine.id);
        }));
    } else {
        list.appendChild(makeNoteItem(me, "+ Add note", true, function () {
            $("#noteInput").value = "";
            $("#noteCount").textContent = "0";
            openModal("noteModal");
        }));
    }

    current.forEach(function (n) {
        if (n.author === me) return;
        list.appendChild(makeNoteItem(n.author, typeIcons[n.type] + " " + n.text, false, function () {
            openThread(n.id);
        }));
    });
}

/* Create a note */
$("#noteTypes").addEventListener("click", function (event) {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    selectedType = chip.dataset.type;
    document.querySelectorAll("#noteTypes .chip").forEach(function (c) {
        c.classList.toggle("selected", c === chip);
    });
});

$("#noteInput").addEventListener("input", function () {
    $("#noteCount").textContent = $("#noteInput").value.length;
});

$("#noteForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const text = $("#noteInput").value.trim();
    if (text === "") return;
    const me = userName || "Student";

    // One note per person, like Instagram
    notes = notes.filter(function (n) { return n.author !== me; });
    notes.push({ id: Date.now(), author: me, type: selectedType, text: text, time: Date.now(), replies: [] });
    save("notes", notes);

    closeModal("noteModal");
    renderNotes();
});

/* Open a note and show replies */
function openThread(id) {
    const note = notes.find(function (n) { return n.id === id; });
    if (!note) return;
    openNoteId = id;

    $("#threadAuthor").textContent = note.author;
    $("#threadNote").textContent = typeIcons[note.type] + " " + note.text;
    $("#threadTime").textContent = timeAgo(note.time);
    $("#deleteNoteBtn").hidden = note.author !== (userName || "Student");
    renderReplies(note);
    openModal("threadModal");
}

function renderReplies(note) {
    const box = $("#repliesList");
    box.innerHTML = "";
    if (note.replies.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "No replies yet. Be the first!";
        box.appendChild(empty);
    }
    note.replies.forEach(function (r) {
        const div = document.createElement("div");
        div.className = "reply";
        const who = document.createElement("b");
        who.textContent = r.author;
        const msg = document.createElement("span");
        msg.textContent = r.text;
        div.append(who, msg);
        box.appendChild(div);
    });
}

$("#replyForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const text = $("#replyInput").value.trim();
    const note = notes.find(function (n) { return n.id === openNoteId; });
    if (text === "" || !note) return;

    note.replies.push({ author: userName || "Student", text: text });
    save("notes", notes);
    $("#replyInput").value = "";
    renderReplies(note);
});

$("#deleteNoteBtn").addEventListener("click", function () {
    notes = notes.filter(function (n) { return n.id !== openNoteId; });
    save("notes", notes);
    closeModal("threadModal");
    renderNotes();
});

renderNotes();
showView("home");