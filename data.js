// Storage keys
const STORAGE_KEYS = {
    BOOKS: 'library_books',
    MEMBERS: 'library_members',
    LOANS: 'library_loans',
    CURRENT_USER: 'library_current_user'
};

// Inisialisasi data awal
function initData() {
    if (!localStorage.getItem(STORAGE_KEYS.BOOKS)) {
        const initialBooks = [
            { id: 1, title: "Pemrograman Java untuk Pemula", author: "Andi Wijaya", genre: "Pendidikan", isbn: "978-602-1234-01", year: 2023, stock: 3, available: 3 },
            { id: 2, title: "Fisika Kuantum", author: "Dr. Budi Santoso", genre: "Ilmiah", isbn: "978-602-1234-02", year: 2022, stock: 2, available: 2 },
            { id: 3, title: "Laskar Pelangi", author: "Andrea Hirata", genre: "Novel", isbn: "978-602-1234-03", year: 2005, stock: 4, available: 4 },
            { id: 4, title: "Steve Jobs Biography", author: "Walter Isaacson", genre: "Biografi", isbn: "978-602-1234-04", year: 2011, stock: 2, available: 2 },
            { id: 5, title: "One Piece Vol.1", author: "Eiichiro Oda", genre: "Komik", isbn: "978-602-1234-05", year: 1997, stock: 5, available: 5 },
            { id: 6, title: "Struktur Data & Algoritma", author: "Rosa A.S.", genre: "Pendidikan", isbn: "978-602-1234-06", year: 2020, stock: 3, available: 3 },
            { id: 7, title: "Bumi Manusia", author: "Pramoedya Ananta Toer", genre: "Novel", isbn: "978-602-1234-07", year: 1980, stock: 3, available: 3 },
            { id: 8, title: "Albert Einstein: Biografi", author: "Walter Isaacson", genre: "Biografi", isbn: "978-602-1234-08", year: 2007, stock: 2, available: 2 },
            { id: 9, title: "Naruto Vol.1", author: "Masashi Kishimoto", genre: "Komik", isbn: "978-602-1234-09", year: 1999, stock: 4, available: 4 },
            { id: 10, title: "Kecerdasan Buatan", author: "Stuart Russell", genre: "Ilmiah", isbn: "978-602-1234-10", year: 2021, stock: 2, available: 2 }
        ];
        localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(initialBooks));
    }
    if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
        localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify([
            { id: 1, name: "Budi Santoso", email: "budi@email.com", phones: ["08123456789"], address: "Jl. Merdeka No. 1", username: "user", password: "user123", joinDate: "2024-01-15" }
        ]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LOANS)) {
        localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify([]));
    }
}

// Helper global
function getBooks() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKS)); }
function saveBooks(books) { localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books)); }
function getMembers() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.MEMBERS)); }
function saveMembers(members) { localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members)); }
function getLoans() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOANS)); }
function saveLoans(loans) { localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans)); }
function getCurrentUser() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)); }
function setCurrentUser(user) { localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user)); }

function login(username, password, role) {
    if (role === 'admin') {
        if (username === 'admin' && password === 'admin123') {
            setCurrentUser({ id: 0, username: 'admin', name: 'Administrator', role: 'admin' });
            return true;
        }
    } else {
        const members = getMembers();
        const member = members.find(m => m.username === username && m.password === password);
        if (member) {
            setCurrentUser({ id: member.id, username: member.username, name: member.name, role: 'user', phones: member.phones });
            return true;
        }
    }
    return false;
}

function logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    window.location.href = 'index.html';
}

function calculateFine(returnDateStr, dueDateStr) {
    const due = new Date(dueDateStr);
    const returned = new Date(returnDateStr);
    if (returned <= due) return 0;
    const days = Math.ceil((returned - due) / (1000 * 3600 * 24));
    return days * 1000;
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

initData();