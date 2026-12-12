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
applyTheme(load("theme", "light"));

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

/* ---------- Page switching ---------- */
const navLinks = document.querySelectorAll(".sidebar nav a");
const viewNames = ["home", "buy", "sell", "request", "account", "help", "dept"];

function showView(name) {
    if (!viewNames.includes(name)) name = "home";
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = true; });
    $("#view-" + name).hidden = false;

    const navName = name === "dept" ? "home" : name; // department pages sit under Home
    navLinks.forEach(function (a) {
        a.classList.toggle("active", a.dataset.view === navName);
    });

    if (name === "account") renderAccount();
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
const categoryEmoji = {
    Book: "📕", Notes: "📝", "Previous Paper": "📄", Assignment: "📋", Project: "💻",
    "Lab Manual": "🧪", PPT: "📊", "Word Doc": "📃", Software: "💿", Hardware: "🧮"
};

let products = load("products", null);
if (!products) {
    products = [
        { id: 1, name: "DBMS Textbook", category: "Book", dept: "CSE", price: 250, desc: "Good condition", seller: "Ravi" },
        { id: 2, name: "Data Structures Book", category: "Book", dept: "CAI", price: 300, desc: "", seller: "Sneha" },
        { id: 3, name: "OS Notes", category: "Notes", dept: "CSE", price: 50, desc: "Handwritten", seller: "Arjun" },
        { id: 4, name: "Scientific Calculator", category: "Hardware", dept: "ECE", price: 400, desc: "", seller: "Sneha" },
        { id: 5, name: "Library Management Project", category: "Project", dept: "CSE", price: 500, desc: "Python + MySQL", seller: "Ravi" }
    ];
    save("products", products);
}

let cart = load("cart", []); // [{id, qty}]

function renderProducts() {
    const grid = $("#productGrid");
    grid.innerHTML = "";

    const cat = $("#filterCategory").value;
    const dept = $("#filterDept").value;
    const sort = $("#sortBy").value;

    let list = products.filter(function (p) {
        return (cat === "" || p.category === cat) &&
               (dept === "" || p.dept === dept || p.dept === "All");
    });
    if (sort === "low") list = list.slice().sort(function (a, b) { return a.price - b.price; });
    if (sort === "high") list = list.slice().sort(function (a, b) { return b.price - a.price; });

    if (list.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = products.length === 0
            ? "Nothing listed yet. Be the first to sell!"
            : "No items match these filters.";
        grid.appendChild(empty);
        return;
    }

    list.forEach(function (p) {
        const card = document.createElement("div");
        card.className = "product";
        card.dataset.name = (p.name + " " + p.category + " " + p.dept).toLowerCase();

        const media = document.createElement("div");
        media.className = "emoji";
        if (p.photo) {
            const img = document.createElement("img");
            img.src = p.photo;
            img.alt = p.name;
            img.className = "product-photo";
            media.appendChild(img);
        } else {
            media.textContent = categoryEmoji[p.category] || "📦";
        }

        const title = document.createElement("h4");
        title.textContent = p.name;

        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent = p.category + " · " + p.dept + " · by " + p.seller;

        const price = document.createElement("div");
        price.className = "price";
        price.textContent = "₹" + p.price;

        card.append(media, title, meta);

        if (p.desc) {
            const desc = document.createElement("div");
            desc.className = "desc";
            desc.textContent = p.desc;
            card.appendChild(desc);
        }

        const btn = document.createElement("button");
        btn.className = "primary-btn";
        btn.textContent = "Add to cart";
        btn.addEventListener("click", function (event) {
            event.stopPropagation(); // don't open the popup
            addToCart(p.id);
        });

        card.append(price, btn);
        card.addEventListener("click", function () { openProduct(p); });
        grid.appendChild(card);
    });

    filterItems(); // keep the search filter applied
}

function openProduct(p) {
    const media = $("#pmMedia");
    media.innerHTML = "";
    if (p.photo) {
        const img = document.createElement("img");
        img.src = p.photo;
        img.alt = p.name;
        media.appendChild(img);
    } else {
        media.textContent = categoryEmoji[p.category] || "📦";
    }
    $("#pmTitle").textContent = p.name;
    $("#pmMeta").textContent = p.category + " · " + p.dept + " · sold by " + p.seller;
    $("#pmDesc").textContent = p.desc || "No description added.";
    $("#pmPrice").textContent = "₹" + p.price;
    $("#pmAdd").onclick = function () {
        addToCart(p.id);
        closeModal("productModal");
    };
    openModal("productModal");
}

["#filterCategory", "#filterDept", "#sortBy"].forEach(function (selector) {
    $(selector).addEventListener("change", renderProducts);
});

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

    // Remove cart entries whose product no longer exists
    cart = cart.filter(function (c) {
        return products.some(function (p) { return p.id === c.id; });
    });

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

/* ---------- Sell page ---------- */
function renderMyListings() {
    const box = $("#myListings");
    box.innerHTML = "";
    const mine = products.filter(function (p) { return p.seller === userName; });

    if (mine.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "You haven't listed anything yet.";
        box.appendChild(empty);
        return;
    }

    mine.forEach(function (p) {
        const row = document.createElement("div");
        row.className = "my-row";

        const name = document.createElement("span");
        name.className = "name";
        name.textContent = (categoryEmoji[p.category] || "📦") + " " + p.name + " · ₹" + p.price;

        const del = document.createElement("button");
        del.className = "del";
        del.textContent = "🗑️";
        del.title = "Delete listing";
        del.addEventListener("click", function () {
            products = products.filter(function (x) { return x.id !== p.id; });
            save("products", products);
            renderProducts();
            renderCart();
            renderMyListings();
        });

        row.append(name, del);
        box.appendChild(row);
    });
}

let photoData = "";

$("#sellPhoto").addEventListener("change", function () {
    const file = this.files[0];
    const preview = $("#photoPreview");
    photoData = "";
    preview.hidden = true;
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        $("#sellError").textContent = "Please choose an image file.";
        return;
    }

    const reader = new FileReader();
    reader.onload = function () {
        const img = new Image();
        img.onload = function () {
            // Shrink the photo so it is small enough to store
            const scale = Math.min(1, 400 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            photoData = canvas.toDataURL("image/jpeg", 0.7);
            preview.src = photoData;
            preview.hidden = false;
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

$("#sellForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const error = $("#sellError");

    const title = $("#sellTitle").value.trim();
    const category = $("#sellCategory").value;
    const dept = $("#sellDept").value;
    const price = Number($("#sellPrice").value);
    const desc = $("#sellDesc").value.trim();

    if (title.length < 3) {
        error.textContent = "Please enter a title (at least 3 letters).";
    } else if (category === "") {
        error.textContent = "Please select a category.";
    } else if (dept === "") {
        error.textContent = "Please select a department.";
    } else if ($("#sellPrice").value === "" || price < 0) {
        error.textContent = "Please enter a valid price.";
    } else {
        error.textContent = "";
        products.unshift({
            id: Date.now(),
            name: title,
            category: category,
            dept: dept,
            price: price,
            desc: desc,
            seller: userName,
            photo: photoData
        });
        save("products", products);
        $("#sellForm").reset();
        photoData = "";
        $("#photoPreview").hidden = true;
        renderProducts();
        renderMyListings();
        showView("buy");
    }
});

renderMyListings();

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
    const colors = ["#A767FF", "#CE4DDB", "#8E4DEE", "#7C6BD6"];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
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

/* ---------- Request page ---------- */
// For now requests are saved in this browser only. Flask will share them later.
let requests = load("requests", null);
if (!requests) {
    const now = Date.now();
    requests = [
        { id: 1, title: "Operating Systems notes", category: "Notes", dept: "CSE", details: "Unit 2 and 3 needed", author: "Ravi", time: now - 5400000, fulfilled: false, replies: [] },
        { id: 2, title: "Digital Electronics textbook", category: "Book", dept: "ECE", details: "Any edition", author: "Sneha", time: now - 10800000, fulfilled: false, replies: [{ author: "Arjun", text: "I have this, message me!" }] }
    ];
    save("requests", requests);
}

function saveRequests() { save("requests", requests); }

function renderRequests() {
    const box = $("#requestList");
    box.innerHTML = "";

    if (requests.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "No requests yet. Post the first one!";
        box.appendChild(empty);
        return;
    }

    requests.forEach(function (r) {
        const card = document.createElement("div");
        card.className = "request-card" + (r.fulfilled ? " done" : "");
        card.dataset.name = (r.title + " " + r.category + " " + r.dept).toLowerCase();

        // Title + status
        const head = document.createElement("div");
        head.className = "request-head";
        const title = document.createElement("h4");
        title.textContent = r.title;
        const status = document.createElement("span");
        status.className = "tag" + (r.fulfilled ? " done" : "");
        status.textContent = r.fulfilled ? "✅ Fulfilled" : "🔎 Looking";
        head.append(title, status);

        // Meta line
        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent = r.category + " · " + r.dept + " · by " + r.author + " · " + timeAgo(r.time);

        card.append(head, meta);

        if (r.details) {
            const details = document.createElement("div");
            details.className = "details";
            details.textContent = r.details;
            card.appendChild(details);
        }

        // Replies
        const replies = document.createElement("div");
        replies.className = "request-replies";
        r.replies.forEach(function (rep) {
            const div = document.createElement("div");
            div.className = "reply";
            const who = document.createElement("b");
            who.textContent = rep.author;
            const msg = document.createElement("span");
            msg.textContent = rep.text;
            div.append(who, msg);
            replies.appendChild(div);
        });
        card.appendChild(replies);

        // Reply form
        const form = document.createElement("form");
        form.className = "reply-form";
        const input = document.createElement("input");
        input.type = "text";
        input.maxLength = 120;
        input.placeholder = "I have this / I can help...";
        const send = document.createElement("button");
        send.type = "submit";
        send.className = "primary-btn small";
        send.textContent = "Reply";
        form.append(input, send);
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const text = input.value.trim();
            if (text === "") return;
            r.replies.push({ author: userName || "Student", text: text });
            saveRequests();
            renderRequests();
        });
        card.appendChild(form);

        // Owner actions
        if (r.author === userName) {
            const actions = document.createElement("div");
            actions.className = "request-actions";

            const toggle = document.createElement("button");
            toggle.textContent = r.fulfilled ? "Reopen" : "Mark as fulfilled";
            toggle.addEventListener("click", function () {
                r.fulfilled = !r.fulfilled;
                saveRequests();
                renderRequests();
            });

            const del = document.createElement("button");
            del.className = "danger";
            del.textContent = "Delete";
            del.addEventListener("click", function () {
                requests = requests.filter(function (x) { return x.id !== r.id; });
                saveRequests();
                renderRequests();
            });

            actions.append(toggle, del);
            card.appendChild(actions);
        }

        box.appendChild(card);
    });

    filterItems(); // keep search filter applied
}

$("#requestForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const error = $("#reqError");

    const title = $("#reqTitle").value.trim();
    const category = $("#reqCategory").value;
    const dept = $("#reqDept").value;
    const details = $("#reqDetails").value.trim();

    if (title.length < 3) {
        error.textContent = "Please describe what you need (at least 3 letters).";
    } else if (category === "") {
        error.textContent = "Please select a category.";
    } else if (dept === "") {
        error.textContent = "Please select a department.";
    } else {
        error.textContent = "";
        requests.unshift({
            id: Date.now(),
            title: title,
            category: category,
            dept: dept,
            details: details,
            author: userName,
            time: Date.now(),
            fulfilled: false,
            replies: []
        });
        saveRequests();
        $("#requestForm").reset();
        renderRequests();
    }
});

renderRequests();

/* ---------- Account page ---------- */
function renderAccount() {
    const me = userName || "Student";

    const avatar = $("#profileAvatar");
    avatar.style.background = avatarColor(me);
    avatar.textContent = me.charAt(0).toUpperCase();

    $("#profileName").textContent = me;
    $("#profileEmail").textContent = currentUser ? currentUser.email : "";
    $("#profileDept").textContent = currentUser && currentUser.dept ? currentUser.dept : "No department";

    if (currentUser && currentUser.dept) $("#profileDeptSelect").value = currentUser.dept;

    const myListings = products.filter(function (p) { return p.seller === me; });
    const myReqs = requests.filter(function (r) { return r.author === me; });
    const cartCount = cart.reduce(function (sum, c) { return sum + c.qty; }, 0);

    $("#statListings").textContent = myListings.length;
    $("#statRequests").textContent = myReqs.length;
    $("#statCart").textContent = cartCount;

    const box = $("#myRequests");
    box.innerHTML = "";
    if (myReqs.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "You haven't posted any requests yet.";
        box.appendChild(empty);
    }
    myReqs.forEach(function (r) {
        const row = document.createElement("div");
        row.className = "my-row";
        const name = document.createElement("span");
        name.className = "name";
        name.textContent = r.title + " · " + r.dept;
        const status = document.createElement("span");
        status.className = "tag" + (r.fulfilled ? " done" : "");
        status.textContent = r.fulfilled ? "✅ Fulfilled" : "🔎 Looking";
        row.append(name, status);
        box.appendChild(row);
    });
}

$("#profileForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const dept = $("#profileDeptSelect").value;
    if (!currentUser) return;

    currentUser.dept = dept;
    save("currentUser", currentUser);

    // Keep the saved accounts list in sync
    const users = load("users", []);
    users.forEach(function (u) {
        if (u.email === currentUser.email) u.dept = dept;
    });
    save("users", users);

    $("#profileDept").textContent = dept;
    $("#profileMsg").textContent = "Saved ✔";
});

$("#accountLogout").addEventListener("click", function () {
    try { localStorage.removeItem("currentUser"); } catch (e) {}
    window.location.href = "login.html";
});

/* ---------- Help page ---------- */
$("#feedbackForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const text = $("#feedbackText").value.trim();
    const msg = $("#feedbackMsg");

    if (text.length < 5) {
        msg.textContent = "Please write at least 5 characters.";
        return;
    }
    // For now feedback is saved in this browser only. Flask will store it later.
    const feedback = load("feedback", []);
    feedback.push({ author: userName || "Student", text: text, time: Date.now() });
    save("feedback", feedback);

    $("#feedbackText").value = "";
    msg.textContent = "Thanks! Your feedback was saved ✔";
});

/* ---------- Home: department circles and cards open the Buy page ---------- */
document.querySelectorAll(".subject").forEach(function (subject) {
    subject.addEventListener("click", function () {
        showDept(subject.dataset.dept);
    });
});

document.querySelectorAll("#view-home .study-item").forEach(function (item) {
    item.addEventListener("click", function () {
        searchInput.value = "";
        $("#filterDept").value = "";
        $("#filterCategory").value = item.dataset.category;
        renderProducts();
        showView("buy");
    });
});

/* ---------- Departments: semester-wise subjects + related resources ---------- */
// Course data lives in curriculum-<dept>.js files (see departments.js).
let currentDept = null;
let currentSem = 1; // 1-8, or "E" for electives
let openCourse = null;

function getCurriculum(dept) {
    return (window.CURRICULUM && window.CURRICULUM[dept]) || null;
}

function showDept(dept) {
    currentDept = dept;
    currentSem = 1;
    searchInput.value = "";
    const info = (window.DEPARTMENTS && window.DEPARTMENTS[dept]) || { name: dept, icon: "🎓" };
    const data = getCurriculum(dept);

    $("#deptIcon").textContent = info.icon;
    $("#deptTitle").textContent = dept + " · " + info.name;
    $("#deptSub").textContent = data ? data.program : "Syllabus coming soon";

    renderDept();
    showView("dept");
    window.scrollTo(0, 0);
}

function renderDept() {
    const data = getCurriculum(currentDept);
    const tabs = $("#semTabs");
    const list = $("#courseList");
    tabs.innerHTML = "";
    list.innerHTML = "";

    if (!data) {
        tabs.hidden = true;
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "The semester-wise syllabus for " + currentDept +
            " has not been added yet. You can still browse resources and request what you need.";
        list.appendChild(empty);
        return;
    }
    tabs.hidden = false;

    data.semesters.forEach(function (sem) {
        tabs.appendChild(makeSemTab("Sem " + sem.n, sem.n));
    });
    tabs.appendChild(makeSemTab("Electives", "E"));

    if (currentSem === "E") {
        data.electives.forEach(function (group) {
            const title = document.createElement("h4");
            title.className = "elective-title";
            title.textContent = group.g;
            list.appendChild(title);
            group.courses.forEach(function (course) { list.appendChild(makeCourseCard(course, group.g)); });
        });
    } else {
        const sem = data.semesters.find(function (s) { return s.n === currentSem; });
        let credits = 0;
        sem.courses.forEach(function (course) {
            const cr = parseInt(course.cr, 10);
            if (!isNaN(cr) && String(course.cr).indexOf("[") === -1) credits += cr;
            list.appendChild(makeCourseCard(course, "Semester " + sem.n));
        });
        const total = document.createElement("p");
        total.className = "muted course-total";
        total.textContent = "Total credits: " + credits + " · " + sem.courses.length + " courses";
        list.appendChild(total);
    }
    filterItems();
}

function makeSemTab(label, value) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (currentSem === value ? " selected" : "");
    chip.textContent = label;
    chip.addEventListener("click", function () {
        currentSem = value;
        renderDept();
    });
    return chip;
}

function makeCourseCard(course, groupName) {
    const card = document.createElement("div");
    card.className = "course-card";
    card.dataset.name = (course.t + " " + course.c + " " + groupName).toLowerCase();

    const info = document.createElement("div");
    const title = document.createElement("h4");
    title.textContent = course.t;
    const meta = document.createElement("div");
    meta.className = "meta";
    const bits = [];
    if (course.c) bits.push(course.c);
    if (course.l) bits.push("L-T-P " + course.l);
    if (course.cr) bits.push(course.cr + (course.cr === "P/F" ? "" : " credits"));
    meta.textContent = bits.join(" · ") || "Choose from the Electives tab";
    info.append(title, meta);

    const arrow = document.createElement("span");
    arrow.className = "arrow";
    arrow.textContent = "›";

    card.append(info, arrow);
    card.addEventListener("click", function () {
        if (!course.c) { currentSem = "E"; renderDept(); window.scrollTo(0, 0); return; }
        openCourseModal(course, groupName);
    });
    return card;
}

/* Words used to find related listings */
const STOP_WORDS = ["and", "for", "the", "with", "using", "introduction", "principles", "fundamentals",
    "foundations", "foundation", "advanced", "systems", "system", "engineering", "laboratory", "programme",
    "project", "phase", "free", "elective", "life", "skills", "engineers", "management", "analysis",
    "design", "applications", "techniques", "computing"];
const ALIASES = {
    database: ["dbms"], dbms: ["database"], operating: ["os"], structures: ["dsa"], algorithms: ["dsa"],
    object: ["oop"], oriented: ["oop"], learning: ["ml"], networks: ["cn", "networking"],
    mathematics: ["maths"], calculus: ["maths"], algebra: ["maths"], optimization: ["maths"],
    probability: ["maths"], programming: ["code"], intelligence: ["ai"], cyber: ["security"]
};

function courseKeywords(title) {
    const words = title.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (w) {
        return w.length >= 3 && STOP_WORDS.indexOf(w) === -1;
    });
    const all = [];
    words.forEach(function (w) {
        all.push(w);
        (ALIASES[w] || []).forEach(function (a) { all.push(a); });
    });
    return all.filter(function (w, i) { return all.indexOf(w) === i; });
}

function wordsOf(text) {
    return text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/);
}

function scoreMatch(text, keywords) {
    const words = wordsOf(text);
    let score = 0;
    keywords.forEach(function (k) { if (words.indexOf(k) !== -1) score++; });
    return score;
}

function openCourseModal(course, groupName) {
    openCourse = course;
    $("#cmTitle").textContent = course.t;

    const tags = $("#cmTags");
    tags.innerHTML = "";
    [course.c, groupName, course.l ? "L-T-P " + course.l : "", course.cr ? course.cr + (course.cr === "P/F" ? "" : " credits") : ""]
        .filter(Boolean).forEach(function (text) {
            const tag = document.createElement("span");
            tag.className = "tag";
            tag.textContent = text;
            tags.appendChild(tag);
        });

    const body = $("#cmBody");
    body.innerHTML = "";
    if (course.o) {
        const obj = document.createElement("p");
        obj.className = "cm-obj";
        obj.textContent = course.o;
        body.appendChild(obj);
    }
    if (course.u && course.u.length) {
        const h = document.createElement("h4");
        h.className = "cm-h";
        h.textContent = "Topics";
        const ul = document.createElement("ul");
        ul.className = "topic-list";
        course.u.forEach(function (u, i) {
            const li = document.createElement("li");
            const b = document.createElement("b");
            b.textContent = "Unit " + (i + 1) + ": ";
            li.append(b, document.createTextNode(u));
            ul.appendChild(li);
        });
        body.append(h, ul);
    }
    if (course.r) {
        const h = document.createElement("h4");
        h.className = "cm-h";
        h.textContent = "Books and references";
        const p = document.createElement("p");
        p.className = "muted cm-ref";
        p.textContent = course.r;
        body.append(h, p);
    }
    if (!course.o && !(course.u && course.u.length) && !course.r) {
        const p = document.createElement("p");
        p.className = "muted";
        p.textContent = "Detailed topics for this course are not in the syllabus file.";
        body.appendChild(p);
    }

    renderRelated(course);
    openModal("courseModal");
}

function renderRelated(course) {
    const box = $("#cmRelated");
    box.innerHTML = "";
    const keywords = courseKeywords(course.t);

    const listings = products.map(function (p) {
        return { p: p, score: scoreMatch(p.name + " " + p.category, keywords) };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 5);

    const asks = requests.filter(function (r) {
        return !r.fulfilled && scoreMatch(r.title, keywords) > 0;
    }).slice(0, 3);

    if (listings.length === 0) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "No listings yet for this subject. Be the first to sell something for it!";
        box.appendChild(empty);
    }

    listings.forEach(function (x) {
        const p = x.p;
        const row = document.createElement("div");
        row.className = "related-row";

        const name = document.createElement("span");
        name.className = "name";
        name.textContent = (categoryEmoji[p.category] || "📦") + " " + p.name + " · ₹" + p.price + " · by " + p.seller;

        const view = document.createElement("button");
        view.type = "button";
        view.className = "text-link";
        view.textContent = "View";
        view.addEventListener("click", function () { openProduct(p); });

        row.append(name, view);
        box.appendChild(row);
    });

    if (asks.length) {
        const h = document.createElement("p");
        h.className = "muted related-note";
        h.textContent = "Students looking for this:";
        box.appendChild(h);
        asks.forEach(function (r) {
            const row = document.createElement("div");
            row.className = "related-row";
            const name = document.createElement("span");
            name.className = "name";
            name.textContent = "🔎 " + r.title + " · by " + r.author;
            row.appendChild(name);
            box.appendChild(row);
        });
    }
}

function goPrefillSell() {
    closeModal("courseModal");
    showView("sell");
    $("#sellTitle").value = openCourse ? openCourse.t : "";
    if (currentDept) $("#sellDept").value = currentDept;
}
function goPrefillRequest(titleText) {
    closeModal("courseModal");
    showView("request");
    $("#reqTitle").value = titleText || "";
    if (currentDept) $("#reqDept").value = currentDept;
}

$("#cmFind").addEventListener("click", function () {
    closeModal("courseModal");
    $("#filterCategory").value = "";
    $("#filterDept").value = "";
    // Search with the keyword that matches the most listings
    let best = "";
    let bestCount = -1;
    if (openCourse) {
        courseKeywords(openCourse.t).forEach(function (k) {
            const count = products.filter(function (p) { return scoreMatch(p.name + " " + p.category, [k]) > 0; }).length;
            if (count > bestCount) { best = k; bestCount = count; }
        });
    }
    searchInput.value = best;
    renderProducts();
    showView("buy");
});
$("#cmRequest").addEventListener("click", function () {
    $("#reqCategory").value = "Notes";
    goPrefillRequest(openCourse ? openCourse.t : "");
});
$("#cmSell").addEventListener("click", goPrefillSell);

$("#deptBack").addEventListener("click", function () { showView("home"); });
$("#deptBrowse").addEventListener("click", function () {
    searchInput.value = "";
    $("#filterCategory").value = "";
    $("#filterDept").value = currentDept;
    renderProducts();
    showView("buy");
});
$("#deptRequest").addEventListener("click", function () {
    $("#reqCategory").value = "";
    goPrefillRequest("");
});

/* ---------- CampusBot: a small helper on the Help page ---------- */
// It is rule-based (it matches words in your question). It answers from this site's
// help topics, the syllabus data and the current listings. A real AI can be connected later.
const chatLog = $("#chatLog");

function addChat(role, text, actions) {
    const msg = document.createElement("div");
    msg.className = "msg " + role;
    msg.textContent = text;
    if (actions && actions.length) {
        const row = document.createElement("div");
        row.className = "msg-actions";
        actions.forEach(function (a) {
            let el;
            if (a.href) {
                el = document.createElement("a");
                el.href = a.href;
                el.target = "_blank";
                el.rel = "noopener noreferrer";
            } else {
                el = document.createElement("button");
                el.type = "button";
                el.addEventListener("click", a.run);
            }
            el.textContent = a.label;
            row.appendChild(el);
        });
        msg.appendChild(row);
    }
    chatLog.appendChild(msg);
    chatLog.scrollTop = chatLog.scrollHeight;
}

function goTo(view, label) {
    return { label: label, run: function () { showView(view); window.scrollTo(0, 0); } };
}

const BOT_TOPICS = [
    { re: /\b(hi|hello|hey|hii|namaste)\b/,
      reply: "Hi! I can help with buying, selling, requests, notes, subjects, tools and coding sites. What would you like to know?" },
    { re: /(sell|list(ing)?|upload).*(item|book|note|project|photo|paper)|how.*sell|\bsell\b|photo/,
      reply: "To sell: open the Sell page, fill in the title, category, department and price (you can add a photo), then tap List item. It shows up on the Buy page straight away.",
      go: [goTo("sell", "Open Sell page")] },
    { re: /\b(buy|purchase|cart|checkout|payment|pay)\b/,
      reply: "To buy: open the Buy page, tap Add to cart on an item, and check your cart on the same page. Checkout and payment are not connected yet, so meet inside the campus to exchange items.",
      go: [goTo("buy", "Open Buy page")] },
    { re: /request|can'?t find|cannot find|not available|looking for/,
      reply: "If you can't find something, post it on the Request page. Other students can reply with 'I have this', and you can mark it as fulfilled later.",
      go: [goTo("request", "Open Request page")] },
    { re: /(share|post|add|reply).*note|note.*(24|hour|expire|bubble|instagram)|\bthought\b|\bdoubt\b/,
      reply: "Notes are short messages (60 characters) at the top of the page. Share a thought, info or doubt. Others can reply, and your note disappears after 24 hours." },
    { re: /dark|light|theme|mode/,
      reply: "Tap the ☀️ / 🌙 button next to the search bar to switch between dark and light mode. CampusShare remembers your choice." },
    { re: /password|forgot|login|log in|sign ?up|register|account|logout|log out/,
      reply: "Use Login / Sign Up on the first screen. If you forgot your password, tap 'Forgot password?' on the login page. You can change your department on the Account page.",
      go: [goTo("account", "Open Account page")] },
    { re: /previous paper|question paper|assignment|lab manual|\bppt|slides|word doc|study material/,
      reply: "Study materials (previous papers, assignments, projects, lab manuals, PPTs, Word docs and notes) are on the Home page under Study Materials. Tap one to see what students have listed." ,
      go: [goTo("home", "Go to Home")] },
    { re: /feedback|complain|problem|bug|report/,
      reply: "You can send feedback with the form just above this chat. Write at least 5 characters and tap Send." },
    { re: /thank|thanks|thx/,
      reply: "You're welcome! Ask me anything else." }
];

const DEPT_WORDS = ["cse", "cai", "cce", "aids", "qc", "ece"];
const NUM_WORDS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };

function botSemesterAnswer(q) {
    let sem = null;
    let m = q.match(/sem(?:ester)?\s*(\d)/) || q.match(/(\d)(?:st|nd|rd|th)?\s*sem/);
    if (m) sem = parseInt(m[1], 10);
    Object.keys(NUM_WORDS).forEach(function (w) {
        if (q.indexOf(w) !== -1 && /sem/.test(q)) sem = NUM_WORDS[w];
    });
    if (!sem || sem < 1 || sem > 8) return false;

    let dept = DEPT_WORDS.find(function (d) { return new RegExp("\\b" + d + "\\b").test(q); });
    dept = dept ? dept.toUpperCase() : (currentUser && currentUser.dept) || "CSE";

    const data = getCurriculum(dept);
    if (!data) {
        addChat("bot", "The " + dept + " syllabus has not been added yet.", [goTo("home", "Go to Home")]);
        return true;
    }
    const courses = data.semesters[sem - 1].courses;
    addChat("bot", dept + " · Semester " + sem + " subjects:\n" + courses.map(function (c) { return "• " + c.t; }).join("\n"), [
        { label: "Open " + dept + " page", run: function () { showDept(dept); currentSem = sem; renderDept(); } }
    ]);
    return true;
}

function botCourseAnswer(q) {
    const GENERIC = ["tell", "about", "what", "whats", "explain", "subject", "subjects", "syllabus", "topics", "topic",
        "show", "semester", "credits", "course", "courses", "are", "how", "does", "please", "give", "info",
        "information", "details", "the", "and", "for", "with", "which", "this", "that", "from"];
    const keys = wordsOf(q).filter(function (w) {
        return w.length >= 3 && GENERIC.indexOf(w) === -1 && STOP_WORDS.indexOf(w) === -1 && DEPT_WORDS.indexOf(w) === -1;
    });
    if (keys.length === 0) return false;

    let best = null;
    Object.keys(window.CURRICULUM || {}).forEach(function (dept) {
        const data = window.CURRICULUM[dept];
        data.semesters.forEach(function (sem) {
            sem.courses.forEach(function (c) {
                if (!c.c) return;
                const matched = keys.filter(function (k) { return wordsOf(c.t).indexOf(k) !== -1; }).length;
                const ratio = matched / keys.length;
                if (matched > 0 && ratio >= 0.6 && (!best || matched > best.matched || (matched === best.matched && dept === (currentUser && currentUser.dept)))) {
                    best = { matched: matched, dept: dept, sem: sem.n, course: c };
                }
            });
        });
    });
    if (!best) return false;

    const c = best.course;
    let text = c.t + " (" + c.c + ")\n" + best.dept + " · Semester " + best.sem + " · " + (c.cr || "?") + " credits";
    if (c.u && c.u.length) text += "\nTopics: " + c.u[0];
    addChat("bot", text, [
        { label: "Open " + best.dept + " page", run: function () { showDept(best.dept); currentSem = best.sem; renderDept(); } },
        { label: "Related resources", run: function () { openCourseModal(c, "Semester " + best.sem); } }
    ]);
    return true;
}

function botToolAnswer(q) {
    const links = Array.from(document.querySelectorAll("#view-home a.item"));
    const found = links.filter(function (a) {
        const name = a.querySelector("small").textContent.toLowerCase();
        return q.indexOf(name) !== -1 || q.replace(/\s/g, "").indexOf(name.replace(/\s/g, "")) !== -1;
    });
    if (found.length === 0) return false;
    addChat("bot", "Here you go:", found.slice(0, 3).map(function (a) {
        return { label: a.querySelector("small").textContent, href: a.href };
    }));
    return true;
}

function botListingAnswer(q) {
    if (!/(available|have|any|anyone|selling|find|looking|show|buy)/.test(q)) return false;
    const keys = courseKeywords(q).filter(function (k) {
        return ["available", "have", "any", "anyone", "selling", "find", "looking", "show", "buy", "there", "listing", "listings"].indexOf(k) === -1;
    });
    if (keys.length === 0) return false;
    const hits = products.filter(function (p) {
        return scoreMatch(p.name + " " + p.category + " " + p.dept, keys) > 0;
    }).slice(0, 4);
    if (hits.length === 0) return false;
    addChat("bot", "I found " + hits.length + " listing(s):\n" + hits.map(function (p) {
        return "• " + p.name + " · ₹" + p.price + " · by " + p.seller;
    }).join("\n"), [goTo("buy", "Open Buy page")]);
    return true;
}

function botReply(question) {
    const q = question.toLowerCase().replace(/[?!.,]/g, " ").replace(/\s+/g, " ").trim();
    if (q === "") return;

    if (botSemesterAnswer(q)) return;
    if (botToolAnswer(q)) return;
    for (let i = 0; i < BOT_TOPICS.length; i++) {
        if (BOT_TOPICS[i].re.test(q)) { addChat("bot", BOT_TOPICS[i].reply, BOT_TOPICS[i].go); return; }
    }
    if (botCourseAnswer(q)) return;
    if (botListingAnswer(q)) return;

    addChat("bot", "Sorry, I don't know that one yet. Try asking about buying, selling, requests, notes, a subject name, a semester (like 'CSE sem 3 subjects') or a tool like LeetCode. You can also send feedback with the form above.");
}

$("#chatForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const text = $("#chatInput").value.trim();
    if (text === "") return;
    addChat("me", text);
    $("#chatInput").value = "";
    setTimeout(function () { botReply(text); }, 250);
});

["How do I sell something?", "CSE sem 3 subjects", "Where is LeetCode?", "Find DBMS notes"].forEach(function (q) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.textContent = q;
    chip.addEventListener("click", function () {
        addChat("me", q);
        setTimeout(function () { botReply(q); }, 250);
    });
    $("#chatSuggest").appendChild(chip);
});

addChat("bot", "Hi! I'm CampusBot 👋 Ask me how CampusShare works, what subjects are in a semester, or where to find a tool. I answer from this site's help topics, syllabus and listings.");

/* ---------- Start ---------- */
renderNotes();
showView("home");