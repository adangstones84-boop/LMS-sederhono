// File: js/main.js
// Logika utama LMS: login, materi, LKPD, dan kirim data ke Apps Script

import { materiData } from './materi.js';

/* GANTI nilai ini dengan URL Web App dari Apps Script kamu */
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw8BUt_GRs0QQXz_FF7ravvwTuCRZZDRVuHJ07Iwus8YY3XG6Uxw8pkT-EZG2V1NcV6Fg/exec";

let siswa = { nama: "", kelas: "" };

window.onload = () => {
  isiDropdownMapel();
  cekLogin();
  document.getElementById('loginBtn').addEventListener('click', login);
};

function isiDropdownMapel() {
  const select = document.getElementById('mapelSelect');
  for (const key in materiData) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = materiData[key].judul;
    select.appendChild(opt);
  }
}

function cekLogin() {
  const saved = localStorage.getItem('siswa');
  if (saved) {
    siswa = JSON.parse(saved);
    tampilkanLMS();
  }
}

function login() {
  siswa.nama = document.getElementById('nama').value.trim();
  siswa.kelas = document.getElementById('kelas').value.trim();
  if (!siswa.nama || !siswa.kelas) {
    alert("Isi Nama dan Kelas!");
    return;
  }
  localStorage.setItem('siswa', JSON.stringify(siswa));
  tampilkanLMS();
}

function tampilkanLMS() {
  document.getElementById('loginCard').style.display = 'none';
  document.getElementById('lmsCard').style.display = 'block';
  document.getElementById('welcome').innerText = `Selamat datang, ${siswa.nama} (${siswa.kelas})`;
}

function logout() {
  localStorage.removeItem('siswa');
  siswa = { nama: "", kelas: "" };
  document.getElementById('loginCard').style.display = '';
  document.getElementById('lmsCard').style.display = 'none';
}

window.logout = logout;

function loadMapel() {
  const key = document.getElementById('mapelSelect').value;
  const materiDiv = document.getElementById('materi');
  const lkpdDiv = document.getElementById('lkpdCard');
  if (!key) {
    materiDiv.innerHTML = '';
    lkpdDiv.innerHTML = '';
    return;
  }

  const m = materiData[key];
  let html = `<h3>${m.judul}</h3><p>${m.narasi}</p>`;
  if (m.slide) html += `<iframe src="${m.slide}" style="width:100%;height:300px;border:0"></iframe>`;
  if (m.video) html += `<iframe src="${m.video}" style="width:100%;height:300px;border:0"></iframe>`;
  if (m.pdf) html += `<p><a href="${m.pdf}" target="_blank">📘 Buka Modul PDF</a></p>`;
  materiDiv.innerHTML = html;

  // LKPD sederhana
  let lkpd = `<h3>LKPD / Asesmen ${m.judul}</h3>`;
  lkpd += `<p>1. Pilihan ganda: Apa itu ${m.judul}?</p>`;
  lkpd += `<select id="q1"><option value="">Pilih jawaban</option><option value="a">A</option><option value="b">B</option></select>`;
  lkpd += `<p>2. Jawaban singkat:</p><textarea id="q2" rows="4"></textarea>`;
  lkpd += `<div style="margin-top:8px"><button class="btn" id="submitBtn">Submit LKPD</button><span id="sending" style="margin-left:8px;display:none">Mengirim...</span></div>`;
  lkpdDiv.innerHTML = lkpd;

  document.getElementById('submitBtn').addEventListener('click', submitLKPD);
}

window.loadMapel = loadMapel;

function showStatus(msg, isError = false, timeout = 4000) {
  const el = document.getElementById('statusMsg');
  el.style.display = 'block';
  el.style.background = isError ? '#ffe6e6' : '#e6ffef';
  el.style.color = isError ? '#900' : '#070';
  el.textContent = msg;
  if (timeout) setTimeout(() => { el.style.display = 'none'; }, timeout);
}

function submitLKPD() {
  const mapel = document.getElementById('mapelSelect').value;
  const q1 = document.getElementById('q1').value;
  const q2 = document.getElementById('q2').value;

  let skor = 0;
  if (q1 === 'a') skor += 50;
  if (q2.trim() !== '') skor += 50;

  const data = {
    nama: siswa.nama,
    kelas: siswa.kelas,
    mapel,
    skor,
    jawaban: { q1, q2 }
  };

  const btn = document.getElementById('submitBtn');
  const sending = document.getElementById('sending');
  btn.disabled = true;
  sending.style.display = 'inline';
  sending.textContent = 'Mengirim...';

  fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(res => res.json())
    .then(resp => {
      if (resp && resp.status === 'ok') {
        showStatus(`LKPD tersimpan. Skor: ${skor}`, false, 8000);
      } else {
        showStatus('Gagal menyimpan: ' + (resp.message || 'Unknown error'), true, 8000);
      }
    })
    .catch(err => {
      showStatus('Gagal kirim ke server: ' + err.message, true, 8000);
    })
    .finally(() => {
      btn.disabled = false;
      sending.style.display = 'none';
    });
}
