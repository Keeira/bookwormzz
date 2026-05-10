let currentUser = null;
let currentBooks = [];
let currentLoans = [];

document.addEventListener('DOMContentLoaded', () => {
    currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== 'user') {
        window.location.href = 'index.html';
        return;
    }
    
    document.getElementById('userName').textContent = currentUser.name;
    loadUserData();
    setupEventListeners();
});

function loadUserData() {
    currentBooks = getBooks();
    currentLoans = getLoans().filter(loan => loan.memberId === currentUser.id && loan.status !== 'returned');
    loadBooks();
    loadMyLoans();
    loadProfile();
}

function loadBooks() {
    const searchTerm = document.getElementById('searchBooks')?.value.toLowerCase() || '';
    const genreFilter = document.getElementById('genreFilter')?.value || '';
    
    let filteredBooks = currentBooks.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchTerm) || 
                             book.author.toLowerCase().includes(searchTerm);
        const matchesGenre = !genreFilter || book.genre === genreFilter;
        return matchesSearch && matchesGenre;
    });
    
    const booksGrid = document.getElementById('booksGrid');
    if (!booksGrid) return;
    
    if (filteredBooks.length === 0) {
        booksGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Tidak ada buku yang ditemukan</p>';
        return;
    }
    
    booksGrid.innerHTML = filteredBooks.map(book => {
        const isBorrowed = currentLoans.some(loan => loan.bookId === book.id);
        const available = book.available > 0 && !isBorrowed;
        
        return `
            <div class="book-card">
                <div class="book-cover">
                    ${getGenreIcon(book.genre)}
                </div>
                <div class="book-info">
                    <div class="book-title">${escapeHtml(book.title)}</div>
                    <div class="book-author">${escapeHtml(book.author)}</div>
                    <div class="book-genre">${book.genre}</div>
                    <div class="book-status ${available ? 'status-available' : 'status-borrowed'}">
                        ${available ? '✓ Tersedia' : '✗ Dipinjam'}
                    </div>
                    ${available ? `<button class="btn-borrow" onclick="showBorrowModal(${book.id})">Pinjam Buku</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function getGenreIcon(genre) {
    const icons = {
        'Pendidikan': '📚', 'Ilmiah': '🔬', 'Novel': '📖', 'Biografi': '👤', 'Komik': '🎨'
    };
    return icons[genre] || '📘';
}

function loadMyLoans() {
    const allLoans = getLoans();
    const myLoans = allLoans.filter(loan => loan.memberId === currentUser.id);
    
    const container = document.getElementById('myLoansTable');
    if (!container) return;
    
    if (myLoans.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Belum ada peminjaman</p>';
        return;
    }
    
    const books = getBooks();
    const html = `
        <table>
            <thead>
                <tr><th>Buku</th><th>Tanggal Pinjam</th><th>Tanggal Kembali</th><th>Status</th><th>Denda</th></tr>
            </thead>
            <tbody>
                ${myLoans.map(loan => {
                    const book = books.find(b => b.id === loan.bookId);
                    const statusClass = loan.status === 'active' ? 'badge-active' : (loan.status === 'late' ? 'badge-late' : 'badge-returned');
                    const statusText = loan.status === 'active' ? 'Aktif' : (loan.status === 'late' ? 'Terlambat' : 'Dikembalikan');
                    return `
                        <tr>
                            <td>${book ? escapeHtml(book.title) : 'Tidak diketahui'}</td>
                            <td>${loan.borrowDate}</td>
                            <td>${loan.dueDate}</td>
                            <td><span class="badge ${statusClass}">${statusText}</span></td>
                            <td>${loan.fine ? 'Rp ' + loan.fine.toLocaleString() : '-'}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

function loadProfile() {
    const member = getMembers().find(m => m.id === currentUser.id);
    if (!member) return;
    
    const container = document.getElementById('profileInfo');
    if (!container) return;
    
    container.innerHTML = `
        <p><strong>Nama:</strong> ${escapeHtml(member.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(member.email)}</p>
        <p><strong>No. Telepon:</strong> ${member.phones.join(', ')}</p>
        <p><strong>Alamat:</strong> ${escapeHtml(member.address || '-')}</p>
        <p><strong>Bergabung sejak:</strong> ${member.joinDate}</p>
    `;
}

let currentBorrowBook = null;

function showBorrowModal(bookId) {
    const book = currentBooks.find(b => b.id === bookId);
    if (!book) return;
    
    currentBorrowBook = book;
    document.getElementById('borrowBookTitle').textContent = book.title;
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('borrowDate').value = today;
    
    document.getElementById('borrowModal').style.display = 'flex';
}

function confirmBorrow() {
    if (!currentBorrowBook) return;
    
    const borrowDate = document.getElementById('borrowDate').value;
    const duration = parseInt(document.getElementById('loanDuration').value);
    
    const dueDate = new Date(borrowDate);
    dueDate.setDate(dueDate.getDate() + duration);
    
    const newLoan = {
        id: Date.now(),
        memberId: currentUser.id,
        bookId: currentBorrowBook.id,
        borrowDate: borrowDate,
        dueDate: dueDate.toISOString().split('T')[0],
        status: 'active',
        fine: 0
    };
    
    const loans = getLoans();
    loans.push(newLoan);
    saveLoans(loans);
    
    // Update book availability
    const books = getBooks();
    const bookIndex = books.findIndex(b => b.id === currentBorrowBook.id);
    books[bookIndex].available--;
    saveBooks(books);
    
    closeModal('borrowModal');
    loadUserData();
    alert('Buku berhasil dipinjam!');
}

function setupEventListeners() {
    const searchInput = document.getElementById('searchBooks');
    if (searchInput) searchInput.addEventListener('input', () => loadBooks());
    
    const genreFilter = document.getElementById('genreFilter');
    if (genreFilter) genreFilter.addEventListener('change', () => loadBooks());
    
    document.querySelectorAll('.close, .modal').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target.classList.contains('close') || e.target.classList.contains('modal')) {
                closeModal(e.target.closest('.modal')?.id);
            }
        });
    });
    
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', () => {
            const page = item.dataset.page;
            document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.getElementById(page + 'Page').classList.add('active');
        });
    });
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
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

function logout() {
    logout();
}