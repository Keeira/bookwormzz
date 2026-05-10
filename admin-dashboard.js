let currentBooks = [];

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    
    loadAdminData();
    setupAdminEvents();
});

function loadAdminData() {
    currentBooks = getBooks();
    loadBooksTable();
    loadMembersTable();
    loadAllLoansTable();
    loadReturnsList();
}

function loadBooksTable() {
    const searchTerm = document.getElementById('searchBooksAdmin')?.value.toLowerCase() || '';
    const genreFilter = document.getElementById('genreFilterAdmin')?.value || '';
    
    let filteredBooks = currentBooks.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchTerm) || 
                             book.author.toLowerCase().includes(searchTerm);
        const matchesGenre = !genreFilter || book.genre === genreFilter;
        return matchesSearch && matchesGenre;
    });
    
    const container = document.getElementById('booksTable');
    if (!container) return;
    
    if (filteredBooks.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Tidak ada data buku</p>';
        return;
    }
    
    const html = `
        <table>
            <thead>
                <tr><th>ID</th><th>Judul</th><th>Pengarang</th><th>Genre</th><th>Stok</th><th>Tersedia</th><th>Aksi</th></tr>
            </thead>
            <tbody>
                ${filteredBooks.map(book => `
                    <tr>
                        <td>${book.id}</td>
                        <td>${escapeHtml(book.title)}</td>
                        <td>${escapeHtml(book.author)}</td>
                        <td>${book.genre}</td>
                        <td>${book.stock}</td>
                        <td>${book.available}</td>
                        <td>
                            <button class="btn-action btn-edit" onclick="editBook(${book.id})">Edit</button>
                            <button class="btn-action btn-delete" onclick="deleteBook(${book.id})">Hapus</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

function loadMembersTable() {
    const members = getMembers();
    const container = document.getElementById('membersTable');
    if (!container) return;
    
    if (members.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Tidak ada data anggota</p>';
        return;
    }
    
    const html = `
        <table>
            <thead>
                <tr><th>ID</th><th>Nama</th><th>Email</th><th>No. Telepon</th><th>Bergabung</th><th>Aksi</th></tr>
            </thead>
            <tbody>
                ${members.map(member => `
                    <tr>
                        <td>${member.id}</td>
                        <td>${escapeHtml(member.name)}</td>
                        <td>${escapeHtml(member.email)}</td>
                        <td>${member.phones.join(', ')}</td>
                        <td>${member.joinDate}</td>
                        <td><button class="btn-action btn-delete" onclick="deleteMember(${member.id})">Hapus</button></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

function loadAllLoansTable() {
    const loans = getLoans();
    const books = getBooks();
    const members = getMembers();
    
    const container = document.getElementById('allLoansTable');
    if (!container) return;
    
    if (loans.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Tidak ada transaksi peminjaman</p>';
        return;
    }
    
    const html = `
        <table>
            <thead>
                <tr><th>ID</th><th>Anggota</th><th>Buku</th><th>Pinjam</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
                ${loans.map(loan => {
                    const book = books.find(b => b.id === loan.bookId);
                    const member = members.find(m => m.id === loan.memberId);
                    const statusClass = loan.status === 'active' ? 'badge-active' : (loan.status === 'late' ? 'badge-late' : 'badge-returned');
                    const statusText = loan.status === 'active' ? 'Aktif' : (loan.status === 'late' ? 'Terlambat' : 'Dikembalikan');
                    return `
                        <tr>
                            <td>${loan.id}</td>
                            <td>${member ? escapeHtml(member.name) : '-'}</td>
                            <td>${book ? escapeHtml(book.title) : '-'}</td>
                            <td>${loan.borrowDate}</td>
                            <td>${loan.dueDate}</td>
                            <td><span class="badge ${statusClass}">${statusText}</span></td>
                            <td>${loan.status !== 'returned' ? `<button class="btn-action btn-return" onclick="showReturnModal(${loan.id})">Kembalikan</button>` : '-'}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

function loadReturnsList() {
    const loans = getLoans().filter(l => l.status !== 'returned');
    const books = getBooks();
    const members = getMembers();
    
    const container = document.getElementById('returnsList');
    if (!container) return;
    
    if (loans.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Tidak ada peminjaman aktif</p>';
        return;
    }
    
    container.innerHTML = loans.map(loan => {
        const book = books.find(b => b.id === loan.bookId);
        const member = members.find(m => m.id === loan.memberId);
        const isLate = new Date() > new Date(loan.dueDate);
        
        return `
            <div class="return-card" onclick="showReturnModal(${loan.id})">
                <div><strong>${member ? escapeHtml(member.name) : '-'}</strong> meminjam <strong>${book ? escapeHtml(book.title) : '-'}</strong></div>
                <div style="font-size: 14px; color: #666; margin-top: 8px;">
                    Jatuh tempo: ${loan.dueDate} ${isLate ? '<span style="color: #ef4444;">(Terlambat!)</span>' : ''}
                </div>
            </div>
        `;
    }).join('');
}

let currentReturnLoan = null;

function showReturnModal(loanId) {
    const loans = getLoans();
    currentReturnLoan = loans.find(l => l.id === loanId);
    if (!currentReturnLoan) return;
    
    const book = getBooks().find(b => b.id === currentReturnLoan.bookId);
    const today = new Date().toISOString().split('T')[0];
    const fine = calculateFine(today, currentReturnLoan.dueDate);
    
    const returnDetails = document.getElementById('returnDetails');
    returnDetails.innerHTML = `
        <p><strong>Buku:</strong> ${book ? book.title : '-'}</p>
        <p><strong>Tanggal Pinjam:</strong> ${currentReturnLoan.borrowDate}</p>
        <p><strong>Jatuh Tempo:</strong> ${currentReturnLoan.dueDate}</p>
        <p><strong>Tanggal Kembali:</strong> ${today}</p>
    `;
    
    const fineInfo = document.getElementById('fineInfo');
    if (fine > 0) {
        fineInfo.innerHTML = `<strong>⚠️ Denda Keterlambatan: Rp ${fine.toLocaleString()}</strong><br>(Rp 1.000/hari)`;
        fineInfo.style.display = 'block';
    } else {
        fineInfo.innerHTML = '';
        fineInfo.style.display = 'none';
    }
    
    document.getElementById('returnModal').style.display = 'flex';
}

function processReturn() {
    if (!currentReturnLoan) return;
    
    const today = new Date().toISOString().split('T')[0];
    const fine = calculateFine(today, currentReturnLoan.dueDate);
    
    // Update loan
    const loans = getLoans();
    const loanIndex = loans.findIndex(l => l.id === currentReturnLoan.id);
    loans[loanIndex].status = 'returned';
    loans[loanIndex].fine = fine;
    loans[loanIndex].returnDate = today;
    saveLoans(loans);
    
    // Update book stock
    const books = getBooks();
    const bookIndex = books.findIndex(b => b.id === currentReturnLoan.bookId);
    books[bookIndex].available++;
    saveBooks(books);
    
    closeModal('returnModal');
    loadAdminData();
    alert(`Buku berhasil dikembalikan${fine > 0 ? ` dengan denda Rp ${fine.toLocaleString()}` : ''}`);
}

// Book CRUD
function showAddBookModal() {
    document.getElementById('bookModalTitle').textContent = 'Tambah Buku';
    document.getElementById('bookForm').reset();
    document.getElementById('bookId').value = '';
    document.getElementById('bookModal').style.display = 'flex';
}

function editBook(bookId) {
    const book = getBooks().find(b => b.id === bookId);
    if (!book) return;
    
    document.getElementById('bookModalTitle').textContent = 'Edit Buku';
    document.getElementById('bookId').value = book.id;
    document.getElementById('bookTitle').value = book.title;
    document.getElementById('bookAuthor').value = book.author;
    document.getElementById('bookGenre').value = book.genre;
    document.getElementById('bookIsbn').value = book.isbn || '';
    document.getElementById('bookYear').value = book.year || '';
    document.getElementById('bookStock').value = book.stock;
    document.getElementById('bookModal').style.display = 'flex';
}

function deleteBook(bookId) {
    if (!confirm('Yakin ingin menghapus buku ini?')) return;
    
    const books = getBooks();
    const filtered = books.filter(b => b.id !== bookId);
    saveBooks(filtered);
    loadAdminData();
}

// Member CRUD
function showAddMemberModal() {
    document.getElementById('memberForm').reset();
    document.getElementById('memberModal').style.display = 'flex';
}

function deleteMember(memberId) {
    if (!confirm('Yakin ingin menghapus anggota ini? Akan menghapus semua riwayat peminjamannya.')) return;
    
    const members = getMembers();
    const filtered = members.filter(m => m.id !== memberId);
    saveMembers(filtered);
    
    // Also delete member's loans
    const loans = getLoans();
    const filteredLoans = loans.filter(l => l.memberId !== memberId);
    saveLoans(filteredLoans);
    
    loadAdminData();
}

// Form submissions
document.getElementById('bookForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const bookId = document.getElementById('bookId').value;
    const books = getBooks();
    
    const bookData = {
        id: bookId ? parseInt(bookId) : Date.now(),
        title: document.getElementById('bookTitle').value,
        author: document.getElementById('bookAuthor').value,
        genre: document.getElementById('bookGenre').value,
        isbn: document.getElementById('bookIsbn').value,
        year: parseInt(document.getElementById('bookYear').value) || new Date().getFullYear(),
        stock: parseInt(document.getElementById('bookStock').value),
        available: parseInt(document.getElementById('bookStock').value)
    };
    
    if (bookId) {
        const index = books.findIndex(b => b.id === parseInt(bookId));
        const oldStock = books[index].stock;
        const oldAvailable = books[index].available;
        books[index] = bookData;
        books[index].available = oldAvailable + (bookData.stock - oldStock);
    } else {
        books.push(bookData);
    }
    
    saveBooks(books);
    closeModal('bookModal');
    loadAdminData();
    alert('Buku berhasil disimpan');
});

document.getElementById('memberForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const members = getMembers();
    const phonesStr = document.getElementById('memberPhones').value;
    const phones = phonesStr.split(',').map(p => p.trim()).filter(p => p);
    
    const memberData = {
        id: Date.now(),
        name: document.getElementById('memberName').value,
        email: document.getElementById('memberEmail').value,
        phones: phones,
        address: document.getElementById('memberAddress').value,
        username: document.getElementById('memberUsername').value,
        password: document.getElementById('memberPassword').value,
        joinDate: new Date().toISOString().split('T')[0]
    };
    
    members.push(memberData);
    saveMembers(members);
    closeModal('memberModal');
    loadAdminData();
    alert('Anggota berhasil ditambahkan');
});

function setupAdminEvents() {
    const searchInput = document.getElementById('searchBooksAdmin');
    if (searchInput) searchInput.addEventListener('input', () => loadBooksTable());
    
    const genreFilter = document.getElementById('genreFilterAdmin');
    if (genreFilter) genreFilter.addEventListener('change', () => loadBooksTable());
    
    document.querySelectorAll('.close, .modal').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target.classList.contains('close') || e.target.classList.contains('modal')) {
                const modal = e.target.closest('.modal');
                if (modal) closeModal(modal.id);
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