// ===== Data & penyimpanan =====
const KEY = 'kosflow-transaksi';
const KATEGORI_PEMASUKAN = ['Kiriman orang tua', 'Freelance'];

const dataAwal = [
    { id: 1, tanggal: '2026-12-01', jenis: 'pemasukan', kategori: 'Kiriman orang tua', nominal: 1500000, metode: 'Transfer', catatan: 'Kiriman bulanan' },
    { id: 2, tanggal: '2026-12-02', jenis: 'pengeluaran', kategori: 'Makan', nominal: 25000, metode: 'Tunai', catatan: 'Makan siang di warteg' },
    { id: 3, tanggal: '2026-12-03', jenis: 'pengeluaran', kategori: 'Listrik', nominal: 50000, metode: 'E-wallet', catatan: 'Token listrik kos' },
    { id: 4, tanggal: '2026-12-04', jenis: 'pengeluaran', kategori: 'Laundry', nominal: 35000, metode: 'Tunai', catatan: 'Laundry mingguan' },
    { id: 5, tanggal: '2026-12-05', jenis: 'pemasukan', kategori: 'Freelance', nominal: 200000, metode: 'E-wallet', catatan: 'Desain poster' }
];

function muatData() {
    try {
        const tersimpan = localStorage.getItem(KEY);
        if (tersimpan) return JSON.parse(tersimpan);
    } catch (e) { /* abaikan, pakai data awal */ }
    return dataAwal.map(function (t) { return Object.assign({}, t); });
}

function simpanData(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* abaikan */ }
}

let transaksi = muatData();

// ===== Fungsi pengolah data =====
function formatRupiah(angka) {
    return 'Rp' + angka.toLocaleString('id-ID');
}

function formatTanggal(iso) {
    const bagian = iso.split('-');               // [tahun, bulan, hari]
    return bagian[2] + '-' + bagian[1] + '-' + bagian[0];
}

function hariIni() {
    const h = new Date();
    const bulan = String(h.getMonth() + 1).padStart(2, '0');
    const hari = String(h.getDate()).padStart(2, '0');
    return h.getFullYear() + '-' + bulan + '-' + hari;
}

function hitungTotal(daftar, jenis) {
    let total = 0;
    for (const t of daftar) {
        if (t.jenis === jenis) total += t.nominal;
    }
    return total;
}

function hitungSaldo(daftar) {
    return hitungTotal(daftar, 'pemasukan') - hitungTotal(daftar, 'pengeluaran');
}

function filterTransaksi(daftar, jenis) {
    if (jenis === 'semua') return daftar;
    return daftar.filter(function (t) { return t.jenis === jenis; });
}

function hitungPerKategori(daftar) {
    const hasil = {};
    for (const t of daftar) {
        if (t.jenis !== 'pengeluaran') continue;
        hasil[t.kategori] = (hasil[t.kategori] || 0) + t.nominal;
    }
    return hasil;
}

function tampilkanNotifikasi(pesan) {
    $('#notifikasi').text(pesan).stop(true, true).fadeIn(200).delay(1800).fadeOut(400);
}

// ===== Halaman Dashboard =====
function renderDashboard() {
    const pemasukan = hitungTotal(transaksi, 'pemasukan');
    const pengeluaran = hitungTotal(transaksi, 'pengeluaran');
    $('#total-pemasukan').text(formatRupiah(pemasukan));
    $('#total-pengeluaran').text(formatRupiah(pengeluaran));
    $('#saldo').text(formatRupiah(pemasukan - pengeluaran));

    // 3 transaksi terbaru
    const terbaru = transaksi.slice().sort(function (a, b) {
        return b.tanggal.localeCompare(a.tanggal) || b.id - a.id;
    }).slice(0, 3);

    const $terbaru = $('#transaksi-terbaru').empty();
    if (terbaru.length === 0) {
        $terbaru.append('<li class="py-3 text-gray-500">Belum ada transaksi.</li>');
    } else {
        for (const t of terbaru) {
            const masuk = t.jenis === 'pemasukan';
            const tanda = masuk ? '+' : '-';
            const warna = masuk ? 'text-green-700' : 'text-red-700';
            $terbaru.append(
                '<li class="flex items-center justify-between py-3">' +
                '<div>' +
                '<p class="font-medium">' + t.kategori + '</p>' +
                '<p class="text-sm text-gray-500">' + formatTanggal(t.tanggal) + ' &middot; ' + t.metode + '</p>' +
                '</div>' +
                '<span class="font-semibold ' + warna + '">' + tanda + formatRupiah(t.nominal) + '</span>' +
                '</li>'
            );
        }
    }

    // Pengeluaran per kategori
    const perKategori = Object.entries(hitungPerKategori(transaksi))
        .sort(function (a, b) { return b[1] - a[1]; });
    const $kategori = $('#kategori-pengeluaran').empty();
    if (perKategori.length === 0) {
        $kategori.append('<li class="text-gray-500">Belum ada pengeluaran.</li>');
    } else {
        for (const pasangan of perKategori) {
            $kategori.append(
                '<li class="flex justify-between"><span>' + pasangan[0] + '</span>' +
                '<span class="font-semibold">' + formatRupiah(pasangan[1]) + '</span></li>'
            );
        }
    }
}

// ===== Halaman Daftar Transaksi =====
function initHalamanTransaksi() {
    let jenisAktif = 'semua';

    function render() {
        const tampil = filterTransaksi(transaksi, jenisAktif);
        const $body = $('#tabel-body').empty();

        if (tampil.length === 0) {
            $body.append('<tr><td colspan="7" class="px-4 py-6 text-center text-gray-500">Belum ada transaksi.</td></tr>');
        } else {
            tampil.forEach(function (t, i) {
                const masuk = t.jenis === 'pemasukan';
                const badge = masuk ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
                const warna = masuk ? 'text-green-700' : 'text-red-700';
                const label = masuk ? 'Pemasukan' : 'Pengeluaran';
                $body.append(
                    '<tr>' +
                    '<td class="px-4 py-3">' + (i + 1) + '</td>' +
                    '<td class="px-4 py-3">' + formatTanggal(t.tanggal) + '</td>' +
                    '<td class="px-4 py-3"><span class="rounded-full px-3 py-1 text-xs font-semibold ' + badge + '">' + label + '</span></td>' +
                    '<td class="px-4 py-3">' + t.kategori + '</td>' +
                    '<td class="px-4 py-3 font-semibold ' + warna + '">' + formatRupiah(t.nominal) + '</td>' +
                    '<td class="px-4 py-3">' + t.metode + '</td>' +
                    '<td class="px-4 py-3"><button type="button" class="btn-hapus rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700" data-id="' + t.id + '">Hapus</button></td>' +
                    '</tr>'
                );
            });
        }

        $('#info-jumlah').text('Menampilkan ' + tampil.length + ' dari ' + transaksi.length + ' transaksi');
        $('#sum-pemasukan').text(formatRupiah(hitungTotal(tampil, 'pemasukan')));
        $('#sum-pengeluaran').text(formatRupiah(hitungTotal(tampil, 'pengeluaran')));
        $('#sum-saldo').text(formatRupiah(hitungSaldo(tampil)));
    }

    $('#filter-jenis').on('change', function () {
        jenisAktif = $(this).val();
        render();
    });

    $('#btn-toggle-ringkasan').on('click', function () {
        $('#panel-ringkasan').slideToggle(250);
    });

    $('#tabel-body').on('click', '.btn-hapus', function () {
        const id = Number($(this).data('id'));
        const $baris = $(this).closest('tr');
        const target = transaksi.find(function (t) { return t.id === id; });
        if (!target) return;
        if (!confirm('Hapus transaksi ' + target.kategori + ' ' + formatRupiah(target.nominal) + '?')) return;

        $baris.fadeOut(300, function () {
            transaksi = transaksi.filter(function (t) { return t.id !== id; });
            simpanData(transaksi);
            render();
            tampilkanNotifikasi('Transaksi berhasil dihapus.');
        });
    });

    render();
}

// ===== Halaman Tambah Transaksi =====
function initFormTambah() {
    $('#tanggal').val(hariIni());

    $('#form-transaksi').on('submit', function (e) {
        e.preventDefault();

        $('.pesan-error').hide();
        $('.field').removeClass('border-red-500').addClass('border-gray-300');

        const tanggal = $('#tanggal').val();
        const jenis = $('#jenis').val();
        const kategori = $('#kategori').val();
        const nominal = Number($('#nominal').val());
        const metode = $('#metode').val();
        const catatan = $('#catatan').val().trim();

        let valid = true;
        let fieldPertama = null;

        function gagal(id, pesan) {
            $('#err-' + id).text(pesan).fadeIn(150);
            $('#' + id).removeClass('border-gray-300').addClass('border-red-500');
            if (!fieldPertama) fieldPertama = id;
            valid = false;
        }

        if (!tanggal) gagal('tanggal', 'Tanggal wajib diisi.');
        if (!jenis) gagal('jenis', 'Pilih jenis transaksi.');
        if (!kategori) gagal('kategori', 'Pilih kategori.');

        // Aturan kategori vs jenis
        if (jenis && kategori) {
            const kategoriMasuk = KATEGORI_PEMASUKAN.includes(kategori);
            if (jenis === 'pengeluaran' && kategoriMasuk) {
                gagal('kategori', 'Kategori ini hanya untuk pemasukan.');
            } else if (jenis === 'pemasukan' && !kategoriMasuk && kategori !== 'Lainnya') {
                gagal('kategori', 'Kategori ini hanya untuk pengeluaran.');
            }
        }

        // Nominal
        if (!nominal || nominal <= 0) {
            gagal('nominal', 'Nominal harus lebih dari 0.');
        } else if (jenis === 'pengeluaran' && nominal > hitungSaldo(transaksi)) {
            gagal('nominal', 'Saldo tidak cukup. Saldo saat ini ' + formatRupiah(hitungSaldo(transaksi)) + '.');
        }

        if (!valid) {
            $('#' + fieldPertama).trigger('focus');
            return;
        }

        const idBaru = transaksi.reduce(function (maks, t) { return Math.max(maks, t.id); }, 0) + 1;
        transaksi.push({ id: idBaru, tanggal: tanggal, jenis: jenis, kategori: kategori, nominal: nominal, metode: metode, catatan: catatan });
        simpanData(transaksi);

        $('#btn-simpan').prop('disabled', true);
        $('#sukses').fadeIn(200);
        setTimeout(function () { window.location.href = 'transaksi.html'; }, 900);
    });
}

// ===== Jalankan sesuai halaman =====
$(function () {
    if ($('#total-pemasukan').length) renderDashboard();
    if ($('#tabel-body').length) initHalamanTransaksi();
    if ($('#form-transaksi').length) initFormTambah();
});