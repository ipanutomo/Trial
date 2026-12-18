// Konfigurasi Aplikasi
const CONFIG = {
  WEB_APP_URL: "https://script.google.com/macros/s/AKfycbx_BZ5MQOIuPLPaPY0OZ5A9rE3xOGeeSzBb-r8-cig0e52d0E5m6VWghG-KDV5XrwOL/exec"
};

// Format angka dengan separator
function formatNumber(num) {
  return num ? num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
}

// Format tanggal ke dd-mm-yy
function formatDate(dateInput) {
  if (!dateInput) return '';
  
  let date;
  
  // Jika sudah format string pendek, return as is
  if (typeof dateInput === 'string' && dateInput.match(/^\d{2}-\d{2}-\d{2}$/)) {
    return dateInput;
  }
  
  // Jika string tanggal panjang (dari GMT)
  if (typeof dateInput === 'string') {
    date = new Date(dateInput);
  } else if (dateInput instanceof Date) {
    date = dateInput;
  } else {
    return dateInput; // Return as is jika tidak bisa diproses
  }
  
  // Cek jika date valid
  if (isNaN(date.getTime())) {
    return dateInput; // Return original jika tidak valid
  }
  
  // Format ke dd-mm-yy
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2); // Ambil 2 digit terakhir
  
  return `${day}-${month}-${year}`;
}

// ===== [BARU] Hitung ringkasan untuk halaman Beranda =====
// Tidak mengubah logika lama, hanya membaca data yang sama.
function updateSummary(data) {
  if (!Array.isArray(data)) return;

  let totalIpl = 0;
  let totalKas = 0;

  data.forEach(row => {
    const ipl        = Number(row.IPL || row.ipl || 0) || 0;
    const rt         = Number(row['RT'] || row.rt || 0) || 0;
    const takziah    = Number(row.TAKZIAH || row.takziah || 0) || 0;
    const lainnya    = Number(row['LAINNYA'] || row.lainnya || 0) || 0;
    const kasGang    = Number(row['KAS GANG'] || row.kas_gang || 0) || 0;
    const kerjaBakti = Number(row['D. KERJA BAKTI'] || row.d_kerja_bakti || 0) || 0;

    totalIpl += ipl;
    totalKas += rt + takziah + lainnya + kasGang + kerjaBakti;
  });

  const elIpl   = document.getElementById('sumIpl');
  const elKas   = document.getElementById('sumKas');
  const elTotal = document.getElementById('sumTotal');

  if (elIpl)   elIpl.textContent   = 'Rp ' + formatNumber(totalIpl);
  if (elKas)   elKas.textContent   = 'Rp ' + formatNumber(totalKas);
  if (elTotal) elTotal.textContent = 'Rp ' + formatNumber(totalIpl + totalKas);
}

// Render data ke tabel - DIPERTAHANKAN (penambahan kecil: updateSummary & empty state)
function renderTable(data) {
  const table = document.getElementById('dataTable');

  // Update ringkasan Beranda (aman: tidak mengganggu render tabel)
  try {
    updateSummary(data);
  } catch (e) {
    console.warn('Gagal memperbarui ringkasan:', e);
  }
  
  if (!data || data.length === 0) {
    table.innerHTML = `
      <tbody>
        <tr>
          <td class="empty-state">
            <i class="fas fa-inbox"></i>
            <p>Tidak ada data untuk ditampilkan</p>
          </td>
        </tr>
      </tbody>`;
    return;
  }

  table.innerHTML = `
    <thead>
      <tr>
        <th>BATCH</th>
        <th>TANGGAL</th>
        <th>IPL</th>
        <th>KAS RT</th>
        <th>TAKZIAH</th>
        <th>LAIN-LAIN</th>
        <th>KAS GANG</th>
        <th>DENDA</th>
        <th>TRANSAKSI</th>
      </tr>
    </thead>
    <tbody>
      ${data.map(row => {
        // Sekarang row adalah object, bukan array
        return `
          <tr>
            <td>${row.BATCH || row.batch || ''}</td>
            <td>${formatDate(row.TANGGAL || row.tanggal || '')}</td>
            <td>${formatNumber(row.IPL || row.ipl || 0)}</td>
            <td>${formatNumber(row['RT'] || row.rt || 0)}</td>
            <td>${formatNumber(row.TAKZIAH || row.takziah || 0)}</td>
            <td>${formatNumber(row['LAINNYA'] || row.lainnya || 0)}</td>
            <td>${formatNumber(row['KAS GANG'] || row.kas_gang || 0)}</td>
            <td>${formatNumber(row['D. KERJA BAKTI'] || row.d_kerja_bakti || 0)}</td>
            <td class="total">${formatNumber(
              (row.IPL || row.ipl || 0) + 
              (row['RT'] || row.rt || 0) + 
              (row.TAKZIAH || row.takziah || 0) + 
              (row['LAINNYA'] || row.lainnya || 0) + 
              (row['KAS GANG'] || row.kas_gang || 0) + 
              (row['D. KERJA BAKTI'] || row.d_kerja_bakti || 0)
            )}</td>
          </tr>
        `;
      }).join('')}
    </tbody>
  `;
}

// Load data dari Google Apps Script - DIPERTAHANKAN SEPENUHNYA
async function loadData() {
  const loadingElement = document.getElementById('loading');
  const errorElement = document.getElementById('error');
  
  try {
    loadingElement.textContent = "Memuat data...";
    loadingElement.style.display = 'block';
    errorElement.textContent = "";
    errorElement.style.display = 'none';

    const url = `${CONFIG.WEB_APP_URL}?endpoint=data&t=${Date.now()}`;
    console.log("Fetching from:", url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });
    
    console.log("Response status:", response.status);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const contentType = response.headers.get('content-type') || '';
    console.log("Content-Type:", contentType);
    
    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON Parse Error:", parseError);
      throw new Error(`Response bukan JSON valid: ${responseText.substring(0, 200)}...`);
    }
    
    console.log("Parsed data:", data);
    
    if (data.status === 'error') {
      throw new Error(data.error.message || 'API mengembalikan error');
    }
    
    if (data.status === 'success') {
      const tableData = data.data || [];
      console.log("Table data:", tableData);
      
      if (tableData.length === 0) {
        throw new Error('Tidak ada data dari spreadsheet');
      }
      
      loadingElement.style.display = 'none';
      renderTable(tableData);
      
      // Show metadata if available
      if (data.metadata) {
        console.log("Metadata:", data.metadata);
      }
      
    } else {
      throw new Error('Format response tidak dikenali');
    }
    
  } catch (error) {
    console.error("Error details:", error);
    loadingElement.style.display = 'none';
    errorElement.textContent = `Gagal memuat data: ${error.message}`;
    errorElement.style.display = 'block';
  }
}

// Test function untuk debugging - DIPERTAHANKAN
async function testAPI() {
  try {
    const testUrl = `${CONFIG.WEB_APP_URL}?endpoint=test&t=${Date.now()}`;
    console.log("Testing API:", testUrl);
    
    const response = await fetch(testUrl);
    const data = await response.json();
    
    console.log("Test API response:", data);
    
    if (data.status === 'success') {
      console.log("✅ API berfungsi normal");
    } else {
      console.log("❌ API error:", data);
    }
  } catch (error) {
    console.error("❌ Test API gagal:", error);
  }
}

// ============================================================
// ===== [BARU] Fungsi pendukung UI Redesign =====
// ============================================================

// Navigasi Bottom Navigation (SPA ringan antar section)
function initBottomNav() {
  const navButtons = document.querySelectorAll('.bottom-nav .nav-item');
  const pages = document.querySelectorAll('.page');

  function showPage(pageName) {
    pages.forEach(page => {
      page.classList.toggle('active', page.id === `page-${pageName}`);
    });
    navButtons.forEach(btn => {
      const isActive = btn.dataset.page === pageName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  });

  // Tombol "Aksi Cepat" di Beranda
  document.querySelectorAll('[data-goto]').forEach(el => {
    el.addEventListener('click', () => showPage(el.dataset.goto));
  });
}

// Search bar: filter baris tabel secara realtime (event delegation-free, aman)
function filterTable() {
  const input = document.getElementById('searchInput');
  if (!input) return;

  const query = (input.value || '').trim().toLowerCase();
  const rows = document.querySelectorAll('#dataTable tbody tr');

  rows.forEach(row => {
    // Lewati baris empty-state
    if (row.querySelector('.empty-state')) return;
    const match = row.textContent.toLowerCase().includes(query);
    row.style.display = match ? '' : 'none';
  });
}

function initSearch() {
  const input = document.getElementById('searchInput');
  if (!input) return;
  input.addEventListener('input', filterTable);
}

// Tombol Refresh (sebelumnya belum terhubung — kini fungsi)
function initRefresh() {
  const btn = document.querySelector('.refresh-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const icon = btn.querySelector('i');
    if (icon) icon.classList.add('fa-spin');
    loadData().finally(() => {
      if (icon) icon.classList.remove('fa-spin');
    });
  });
}

// Tampilkan tanggal hari ini di Beranda
function renderToday() {
  const el = document.getElementById('todayDate');
  if (!el) return;

  const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const d = new Date();

  el.textContent = `${hari[d.getDay()]}, ${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

// ============================================================
// Inisialisasi
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  // Navigasi & interaksi UI baru
  initBottomNav();
  initSearch();
  initRefresh();
  renderToday();

  // Kompatibilitas: toggle sidebar lama (jika elemen masih ada di versi lain)
  const menuToggle = document.querySelector('.menu-toggle');
  if (menuToggle && document.querySelector('.sidebar')) {
    menuToggle.addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('active');
      document.querySelector('.main-content').classList.toggle('sidebar-active');
      document.body.classList.toggle('sidebar-open');
    });
  }

  // Test API terlebih dahulu
  testAPI();

  // Load data awal
  setTimeout(() => {
    loadData();
  }, 1000); // Delay 1 detik untuk memastikan test selesai
});