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
const viewNames = ["home", "buy", "sell", "request", "account", "help"];

function showView(name) {
    if (!viewNames.includes(name)) name = "home";
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = true; });
    $("#view-" + name).hidden = false;

    navLinks.forEach(function (a) {
        a.classList.toggle("active", a.dataset.view === name);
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
    Book: "📕", Notes: "📝", Project: "💻", Software: "💿", Hardware: "🧮"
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
    const colors = ["#EA7186", "#7A77B9", "#BD9DEA", "#E08A5B"];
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
        searchInput.value = "";
        $("#filterCategory").value = "";
        $("#filterDept").value = subject.dataset.dept;
        renderProducts();
        showView("buy");
    });
});

document.querySelectorAll("#view-home .item").forEach(function (item) {
    item.addEventListener("click", function () {
        $("#filterCategory").value = "";
        $("#filterDept").value = "";
        searchInput.value = item.dataset.name;
        renderProducts();
        showView("buy");
    });
});

/* ---------- Start ---------- */
renderNotes();
showView("home");