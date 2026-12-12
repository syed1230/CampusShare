// The six departments shown on Home.
// "data" is true only when a curriculum file (curriculum-xxx.js) has been added for it.
// To add a department's syllabus: create curriculum-<dept>.js (copy curriculum-cse.js),
// add its <script> tag in index.html, and it will show up automatically.
window.DEPARTMENTS = {
    CSE:  { name: "Computer Science and Engineering",        icon: "🖥️" },
    CAI:  { name: "Computer Science and AI",                 icon: "🤖" },
    CCE:  { name: "Computer and Communication Engineering",  icon: "🌐" },
    AIDS: { name: "Artificial Intelligence and Data Science", icon: "📊" },
    QC:   { name: "Quantum Computing",                       icon: "⚛️" },
    ECE:  { name: "Electronics and Communication Engineering", icon: "📡" }
};