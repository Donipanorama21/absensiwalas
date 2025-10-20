// ===================== KONFIGURASI =====================
const SCRIPT_URL = "https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec";  // Ganti dengan URL Web Appmu

// ===================== ELEMENT =====================
const kelasSelect = document.getElementById("kelas");
const daftarSiswaDiv = document.getElementById("daftarSiswa");
const tabelBody = document.getElementById("tabelBody");
const formAbsensi = document.getElementById("formAbsensi");
const tanggalInput = document.getElementById("tanggal");

const toggleNilaiBtn = document.getElementById("toggleNilaiBtn");
const nilaiFormSection = document.getElementById("rekap-nilai");
const nilaiForm = document.getElementById("nilaiForm");
const kelasNilaiSelect = document.getElementById("kelasNilai");
const namaSiswaNilaiSelect = document.getElementById("namaSiswaNilai");
const nilaiUHInput = document.getElementById("nilaiUH");
const nilaiTugasInput = document.getElementById("nilaiTugas");
const nilaiUTSInput = document.getElementById("nilaiUTS");
const nilaiUASInput = document.getElementById("nilaiUAS");

const btn1Bulan = document.getElementById("rekapBulan");
const btn3Bulan = document.getElementById("rekap3Bulan");
const btn6Bulan = document.getElementById("rekap6Bulan");
const rekapContainer = document.getElementById("rekapContainer");
const rekapSection = document.getElementById("rekapSection");
const btnDownloadExcel = document.getElementById("btnDownloadRekap");

const toggleDataSiswaBtn = document.getElementById("toggleDataSiswaBtn");
const dataSiswaSection = document.getElementById("data-siswa-rekap");
const formFilterRekap = document.getElementById("formFilterRekap");
const filterKelasSelect = document.getElementById("filterKelas");
const filterNamaSelect = document.getElementById("filterNama");
const filterMapelSelect = document.getElementById("filterMapel");
const filterGuruSelect = document.getElementById("filterGuru");
const filterTahunSelect = document.getElementById("filterTahun");
const filterBulanSelect = document.getElementById("filterBulan");
const filterSemesterSelect = document.getElementById("filterSemester");

const detailSiswaContainer = document.getElementById("detailSiswaContainer");

let dataSiswaAbsensi = [];

// ===================== UTIL =====================
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) {
    console.warn("Toast element tidak ada:", message);
    alert(message);
    return;
  }
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"'`=\/]/g, function (s) {
    return ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
      "/": "&#x2F;",
      "`": "&#x60;",
      "=": "&#x3D;",
    })[s];
  });
}

// ===================== MUNCULKAN SISWA OTOMATIS =====================
async function loadSiswa(kelas) {
  if (!kelas) {
    daftarSiswaDiv.classList.add("hidden");
    tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;">Pilih kelas terlebih dahulu...</td></tr>`;
    return;
  }
  tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;">Memuat data siswa...</td></tr>`;
  daftarSiswaDiv.classList.remove("hidden");

  const timestamp = new Date().getTime();
  const url = `${SCRIPT_URL}?action=getSiswa&kelas=${encodeURIComponent(kelas)}&_=${timestamp}`;

  try {
    const res = await fetch(url);
    const text = await res.text();
    console.debug("[loadSiswa] raw:", text);
    const json = JSON.parse(text);
    if (json.status === "error") {
      tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:red;">${json.message || "Error server"}</td></tr>`;
      showToast(`⚠️ ${json.message || "Error server"}`);
      return;
    }
    const siswaData = json.data || [];
    if (!Array.isArray(siswaData) || siswaData.length === 0) {
      tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:gray;">Tidak ada data siswa untuk kelas ini.</td></tr>`;
      showToast("⚠️ Data siswa kosong untuk kelas terpilih.");
      dataSiswaAbsensi = [];
      return;
    }
    dataSiswaAbsensi = siswaData;
    renderTabelSiswa(siswaData);
  } catch (err) {
    console.error("[loadSiswa] error:", err);
    tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:red;">Gagal memuat data. Cek server.</td></tr>`;
    showToast("❌ Gagal memuat data siswa.");
  }
}

function renderTabelSiswa(data) {
  tabelBody.innerHTML = "";
  data.forEach((s, i) => {
    const nama = s.nama || `Siswa ${i + 1}`;
    const jk = s.jk || "-";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${escapeHtml(nama)}</td>
      <td>${escapeHtml(jk)}</td>
      <td>
        <select name="kehadiran" data-nama="${escapeHtml(nama)}">
          <option value="Hadir">Hadir</option>
          <option value="Sakit">Sakit</option>
          <option value="Izin">Izin</option>
          <option value="Alpha">Alpha</option>
        </select>
      </td>
    `;
    tabelBody.appendChild(tr);
  });
}

kelasSelect && kelasSelect.addEventListener("change", (e) => loadSiswa(e.target.value));

// ===================== SIMPAN ABSENSI ke server =====================
formAbsensi && formAbsensi.addEventListener("submit", async (e) => {
  e.preventDefault();

  const kelas = kelasSelect.value;
  const tanggal = tanggalInput.value;
  const mapel = document.getElementById("mapel").value;
  const guru = document.getElementById("guru").value;

  if (!kelas || !tanggal || !mapel || !guru) {
    showToast("⚠️ Harap lengkapi Kelas, Tanggal, Mapel, dan Guru!");
    return;
  }

  const absensiData = [];
  document.querySelectorAll('#tabelBody select[name="kehadiran"]').forEach(select => {
    absensiData.push({
      nama: select.dataset.nama,
      kehadiran: select.value
    });
  });

  if (absensiData.length === 0) {
    showToast("⚠️ Daftar siswa kosong. Pilih kelas terlebih dahulu.");
    return;
  }

  showToast("🔄 Mengirim data absensi...");

  const payload = {
    action: "simpanAbsensi",
    kelas: kelas,
    tanggal: tanggal,
    mapel: mapel,
    guru: guru,
    absensi: absensiData
  };

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=UTF-8" },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    console.debug("[simpanAbsensi] raw:", text);
    const result = JSON.parse(text);
    if (result.status === "success") {
      showToast(`✅ ${result.message || "Absensi berhasil disimpan!"}`);
      formAbsensi.reset();
      daftarSiswaDiv.classList.add("hidden");
      tabelBody.innerHTML = `<tr><td colspan="4" style="text-align:center;">Pilih kelas terlebih dahulu...</td></tr>`;
      kelasSelect.selectedIndex = 0;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      showToast(`❌ Gagal Simpan Absensi: ${result.message || "Error"}`);
    }
  } catch (err) {
    console.error("[simpanAbsensi] error:", err);
    showToast("❌ Gagal kirim absensi. Cek koneksi.");
  }
});

// ===================== FORM NILAI =====================
toggleNilaiBtn && toggleNilaiBtn.addEventListener("click", () => {
  nilaiFormSection.classList.toggle("hidden");
  toggleNilaiBtn.textContent = nilaiFormSection.classList.contains("hidden")
    ? "🎓 Input Form Nilai"
    : "Tutup Form Nilai";
  dataSiswaSection.classList.add("hidden");
  detailSiswaContainer.classList.add("hidden");
  toggleDataSiswaBtn && (toggleDataSiswaBtn.textContent = "🔍 Data Siswa");
});

kelasNilaiSelect && kelasNilaiSelect.addEventListener("change", async (e) => {
  const kelas = e.target.value;
  namaSiswaNilaiSelect.innerHTML = `<option value="">-- Pilih Nama Siswa --</option>`;
  if (!kelas) return;

  namaSiswaNilaiSelect.innerHTML = `<option value="">Memuat...</option>`;
  const timestamp = new Date().getTime();
  const url = `${SCRIPT_URL}?action=getSiswa&kelas=${encodeURIComponent(kelas)}&_=${timestamp}`;

  try {
    const res = await fetch(url);
    const text = await res.text();
    console.debug("[kelasNilai change] raw:", text);
    const json = JSON.parse(text);
    const siswaList = json.data || [];
    namaSiswaNilaiSelect.innerHTML = `<option value="">-- Pilih Nama Siswa --</option>`;
    if (!Array.isArray(siswaList) || siswaList.length === 0) {
      namaSiswaNilaiSelect.innerHTML = `<option value="">Tidak ada siswa ditemukan</option>`;
      return;
    }
    siswaList.forEach(s => {
      const nama = s.nama;
      if (nama) {
        const opt = document.createElement("option");
        opt.value = nama;
        opt.textContent = nama;
        namaSiswaNilaiSelect.appendChild(opt);
      }
    });
  } catch (err) {
    console.error("[kelasNilai change] error:", err);
    showToast("Gagal memuat daftar siswa nilai!");
    namaSiswaNilaiSelect.innerHTML = `<option value="">Gagal memuat siswa</option>`;
  }
});

nilaiForm && nilaiForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const kelas = kelasNilaiSelect.value;
  const nama = namaSiswaNilaiSelect.value;
  const nilaiUH = nilaiUHInput.value;
  const nilaiTugas = nilaiTugasInput.value;
  const nilaiUTS = nilaiUTSInput.value;
  const nilaiUAS = nilaiUASInput.value;

  if (!kelas || !nama || nilaiUH === "" || nilaiTugas === "" || nilaiUTS === "" || nilaiUAS === "") {
    showToast("⚠️ Harap lengkapi semua data nilai dan siswa.");
    return;
  }

  if (isNaN(nilaiUH) || isNaN(nilaiTugas) || isNaN(nilaiUTS) || isNaN(nilaiUAS)) {
    showToast("⚠️ Nilai harus berupa angka valid.");
    return;
  }

  showToast("🔄 Mengirim data nilai...");

  const payload = {
    action: "simpanNilai",
    kelas: kelas,
    nama: nama,
    nilaiUH: Number(nilaiUH),
    nilaiTugas: Number(nilaiTugas),
    nilaiUTS: Number(nilaiUTS),
    nilaiUAS: Number(nilaiUAS),
  };

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=UTF-8" },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    console.debug("[simpanNilai] raw:", text);
    const result = JSON.parse(text);
    if (result.status === "success") {
      showToast(`✅ ${result.message || "Nilai berhasil disimpan!"}`);
      nilaiForm.reset();
      toggleNilaiBtn.click();
      namaSiswaNilaiSelect.innerHTML = `<option value="">-- Pilih Nama Siswa --</option>`;
    } else {
      showToast(`❌ Gagal Simpan Nilai: ${result.message || "Error"}`);
    }
  } catch (err) {
    console.error("[simpanNilai] error:", err);
    showToast("❌ Gagal kirim nilai. Cek koneksi.");
  }
});

// ===================== REKAP & FILTER =====================
toggleDataSiswaBtn && toggleDataSiswaBtn.addEventListener("click", () => {
  dataSiswaSection.classList.toggle("hidden");
  toggleDataSiswaBtn.textContent = dataSiswaSection.classList.contains("hidden")
    ? "🔍 Data Siswa"
    : "Tutup Filter Siswa";

  nilaiFormSection.classList.add("hidden");
  toggleNilaiBtn.textContent = "🎓 Input Form Nilai";
  detailSiswaContainer.classList.add("hidden");

  if (!dataSiswaSection.classList.contains("hidden")) {
    populateFilterOptions();
  }
});

filterKelasSelect && filterKelasSelect.addEventListener("change", async (e) => {
  const kelas = e.target.value;
  filterNamaSelect.innerHTML = `<option value="">Semua Siswa</option>`;
  if (!kelas) return;

  filterNamaSelect.innerHTML = `<option value="">Memuat Siswa...</option>`;
  const timestamp = new Date().getTime();
  const url = `${SCRIPT_URL}?action=getSiswa&kelas=${encodeURIComponent(kelas)}&_=${timestamp}`;

  try {
    const res = await fetch(url);
    const text = await res.text();
    const json = JSON.parse(text);
    const siswaList = json.data || [];
    filterNamaSelect.innerHTML = `<option value="">Semua Siswa</option>`;
    siswaList.forEach(s => {
      const nama = s.nama;
      if (nama) {
        const opt = document.createElement("option");
        opt.value = nama;
        opt.textContent = nama;
        filterNamaSelect.appendChild(opt);
      }
    });
  } catch (err) {
    console.error("[filterKelas change] error:", err);
    showToast("Gagal memuat filter siswa!");
    filterNamaSelect.innerHTML = `<option value="">Gagal memuat siswa</option>`;
  }
});

function populateFilterOptions() {
  const currentYear = new Date().getFullYear();
  filterTahunSelect.innerHTML = `<option value="">Semua Tahun</option>`;
  for (let i = 0; i < 5; i++) {
    const year = currentYear - i;
    const opt = document.createElement("option");
    opt.value = year;
    opt.textContent = year;
    filterTahunSelect.appendChild(opt);
  }
  const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  filterBulanSelect.innerHTML = `<option value="">Semua Bulan</option>`;
  monthNames.forEach((name, idx) => {
    const opt = document.createElement("option");
    opt.value = idx + 1;
    opt.textContent = name;
    filterBulanSelect.appendChild(opt);
  });
  filterSemesterSelect.innerHTML = `<option value="">Semua Semester</option>`;
  ["Ganjil", "Genap"].forEach(s => {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    filterSemesterSelect.appendChild(opt);
  });
}

formFilterRekap && formFilterRekap.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData(formFilterRekap);
  const params = new URLSearchParams();
  for (const [key, value] of formData.entries()) {
    if (value) params.append(key, value);
  }

  if (
    params.get("filterNama") &&
    params.get("filterKelas") &&
    params.toString().split("&").length === 2
  ) {
    await displaySiswaDetail(params.get("filterNama"), params.get("filterKelas"));
  } else {
    await loadRekap(12, params.toString());
  }

  dataSiswaSection.classList.add("hidden");
  toggleDataSiswaBtn.textContent = "🔍 Data Siswa";
});

async function loadRekap(bulan, filterParams = "") {
  try {
    rekapContainer.innerHTML = `<p class="loading-message">Memuat rekap...</p>`;
    detailSiswaContainer.classList.add("hidden");
    if (btnDownloadExcel) btnDownloadExcel.classList.add("hidden");

    const timestamp = new Date().getTime();
    let url = `${SCRIPT_URL}?action=getRekap&bulan=${bulan}`;
    if (filterParams) url += `&${filterParams}`;
    url += `&_=${timestamp}`;

    const res = await fetch(url);
    const text = await res.text();
    console.debug("[loadRekap] raw:", text);
    const json = JSON.parse(text);
    if (json.status === "success" && Array.isArray(json.data) && json.data.length > 0) {
      renderRekap(json.data);
      if (btnDownloadExcel) btnDownloadExcel.classList.remove("hidden");
      rekapSection.scrollIntoView({ behavior: "smooth" });
      showToast("✅ Rekap berhasil dimuat!");
    } else {
      rekapContainer.innerHTML = `<p class="error-message">Tidak ada data ditemukan.</p>`;
      showToast("⚠️ Tidak ada data.");
    }
  } catch (err) {
    console.error("[loadRekap] error:", err);
    rekapContainer.innerHTML = `<p class="error-message">❌ Gagal memuat rekap.</p>`;
    showToast("❌ Gagal memuat rekap!");
  }
}

function renderRekap(data) {
  let html = `
    <div class="rekap-header"><h2>📊 Hasil Rekap Siswa</h2></div>
    <table class="rekap-table">
      <thead>
        <tr>
          <th>No</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th>Hadir</th>
          <th>Sakit</th>
          <th>Izin</th>
          <th>Alpha</th>
          <th>% Hadir</th>
          <th>Nilai Akhir</th>
        </tr>
      </thead>
      <tbody>
  `;
  data.forEach((s, i) => {
    const hadir = s.hadir || 0;
    const sakit = s.sakit || 0;
    const izin = s.izin || 0;
    const alpha = s.alpha || 0;
    const total = hadir + sakit + izin + alpha;
    const persen = total > 0 ? ((hadir / total) * 100).toFixed(1) + "%" : "0.0%";
    const nilaiAkhir = s.nilaiAkhir != null ? s.nilaiAkhir : "-";
    html += `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(s.nama)}</td>
        <td>${escapeHtml(s.kelas || "")}</td>
        <td>${hadir}</td>
        <td>${sakit}</td>
        <td>${izin}</td>
        <td>${alpha}</td>
        <td>${persen}</td>
        <td>${nilaiAkhir}</td>
      </tr>
    `;
  });
  html += `</tbody></table>`;
  rekapContainer.innerHTML = html;
}

btn1Bulan && btn1Bulan.addEventListener("click", () => loadRekap(1));
btn3Bulan && btn3Bulan.addEventListener("click", () => loadRekap(3));
btn6Bulan && btn6Bulan.addEventListener("click", () => loadRekap(6));

if (btnDownloadExcel) {
  btnDownloadExcel.addEventListener("click", async () => {
    showToast("Memulai download...");
    try {
      window.open(`${SCRIPT_URL}?action=downloadRekapFixed`, "_blank");
      showToast("✅ Download dimulai!");
    } catch (err) {
      console.error(err);
      showToast("❌ Gagal mulai download.");
    }
  });
}

// ===================== DETAIL SISWA =====================
async function displaySiswaDetail(nama, kelas) {
  detailSiswaContainer.classList.remove("hidden");
  const timestamp = new Date().getTime();
  const url = `${SCRIPT_URL}?action=getDetailSiswa&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}&_=${timestamp}`;
  try {
    const res = await fetch(url);
    const text = await res.text();
    console.debug("[displaySiswaDetail] raw:", text);
    const json = JSON.parse(text);
    if (json.status === "success" && json.data) {
      renderSiswaDetail(json.data);
    } else {
      detailSiswaContainer.innerHTML = `<p>Tidak ada detail. Nama: ${escapeHtml(nama)}, Kelas: ${escapeHtml(kelas)}</p>`;
    }
  } catch (err) {
    console.error("[displaySiswaDetail] error:", err);
    detailSiswaContainer.innerHTML = `<p>Gagal ambil detail. Nama: ${escapeHtml(nama)}, Kelas: ${escapeHtml(kelas)}</p>`;
  }
}

function renderSiswaDetail(data) {
  detailSiswaContainer.innerHTML = "<pre>" + JSON.stringify(data, null, 2) + "</pre>";
}
