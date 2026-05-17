/* ═══════════════════════════════════════════════════════
   STATE MANAGEMENT & DATABASE SYNC
══════════════════════════════════════════════════════════ */
let ingredients = [];
let shoppingList = [];
let mealSchedule = {
  'Senin': [], 'Selasa': [], 'Rabu': [], 'Kamis': [], 'Jumat': [], 'Sabtu': [], 'Minggu': []
};

/**
 * Mengambil seluruh data terupdate dari database MariaDB via api.php
 */
async function loadDataFromDatabase() {
  try {
    const response = await fetch('api.php');
    if (!response.ok) throw new Error('Respon server bermasalah');
    
    const dbData = await response.json();
    
    // Mapping data dari database ke state lokal aplikasi
    ingredients = dbData.ingredients || [];
    shoppingList = dbData.shoppingList || [];
    
    // Pastikan struktur objek kalender tetap terjaga jika dari server kosong
    mealSchedule = dbData.mealSchedule && Object.keys(dbData.mealSchedule).length > 0 
      ? dbData.mealSchedule 
      : { 'Senin': [], 'Selasa': [], 'Rabu': [], 'Kamis': [], 'Jumat': [], 'Sabtu': [], 'Minggu': [] };

    // Render ulang komponen UI agar sinkron dengan data terbaru
    renderIngredientsChips();
    updateBadges();
    
    // Render tab aktif secara dinamis saat data kelar di-load
    const activeTabButton = document.querySelector('.tab-btn.active');
    if (activeTabButton) {
      const activeTabId = activeTabButton.id.replace('tab-', '');
      if (activeTabId === 'shopping') renderShoppingList();
      if (activeTabId === 'schedule') renderScheduleTab();
    }
  } catch (err) {
    console.error('Gagal mengambil data dari MariaDB Server:', err);
    showToast('❌ Koneksi ke Database Server Putus!');
  }
}

/**
 * Mengirimkan state data terbaru ke server untuk disimpan permanen ke MariaDB
 */
async function syncDataToDatabase(actionType, payloadData = {}) {
  try {
    const response = await fetch('api.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: actionType,
        ...payloadData
      })
    });
    
    const result = await response.json();
    if (result.status === 'success') {
      // Ambil data terbaru dari server setelah berhasil memanipulasi DB
      await loadDataFromDatabase();
      return true;
    } else {
      throw new Error(result.message || 'Server gagal memproses query');
    }
  } catch (err) {
    console.error('Gagal sinkronisasi ke MariaDB:', err);
    showToast('❌ Gagal menyimpan data ke Server CentOS');
    return false;
  }
}

/* ═══════════════════════════════════════════════════════
   DATABASE RESEP YANG LEBIH BERVARIASI (16 RESEP)
══════════════════════════════════════════════════════════ */
const RECIPE_DB = [
  {
    id: 'nasigoreng',
    name: 'Nasi Goreng Spesial',
    icon: '🍚', time: '15 mnt', servings: 2, difficulty: 'Mudah',
    desc: 'Nasi goreng rumahan lezat, praktis, dan disukai semua orang.',
    ingredients: ['nasi putih', 'telur', 'bawang putih', 'bawang merah', 'kecap manis', 'minyak goreng', 'garam'],
    steps: ['Tumis duo bawang sampai wangi.', 'Masukkan telur lalu diorak-arik.', 'Tambahkan nasi, kecap, garam. Aduk rata 3 menit.']
  },
  {
    id: 'tumissayur',
    name: 'Tumis Sayur Campur',
    icon: '🥦', time: '12 mnt', servings: 3, difficulty: 'Mudah',
    desc: 'Opsi sehat penuh serat memanfaatkan sayur apa saja di kulkas.',
    ingredients: ['wortel', 'bayam', 'kangkung', 'bawang putih', 'saus tiram', 'minyak goreng'],
    steps: ['Tumis bawang putih teriris.', 'Masukkan wortel tipis terlebih dahulu.', 'Masukkan bayam/kangkung dan saus tiram. Masak cepat.']
  },
  {
    id: 'supayam',
    name: 'Sup Ayam Bening',
    icon: '🍲', time: '35 mnt', servings: 4, difficulty: 'Sedang',
    desc: 'Sup hangat kaya nutrisi, sangat bagus untuk kebugaran tubuh.',
    ingredients: ['ayam', 'wortel', 'kentang', 'bawang putih', 'daun bawang', 'seledri', 'garam'],
    steps: ['Rebus ayam hingga empuk buang buihnya.', 'Tumis bawang putih halus masukkan ke kuah.', 'Masukkan kentang & wortel, masak hingga empuk, taburi daun bawang.']
  },
  {
    id: 'omelet',
    name: 'Omelet Keju Tomat',
    icon: '🍳', time: '10 mnt', servings: 1, difficulty: 'Mudah',
    desc: 'Sarapan padat gizi siap saji dalam hitungan menit.',
    ingredients: ['telur', 'keju', 'tomat', 'mentega', 'garam'],
    steps: ['Kocok telur bersama garam.', 'Lelehkan mentega di teflon, tuangkan telur.', 'Taburi potongan tomat dan parutan keju lalu lipat dua.']
  },
  {
    id: 'miegoreng',
    name: 'Mie Goreng Pedas Kilat',
    icon: '🍜', time: '15 mnt', servings: 2, difficulty: 'Mudah',
    desc: 'Mie instan atau mie basah yang dimodifikasi rasa warung tenda.',
    ingredients: ['mie', 'telur', 'bawang putih', 'cabai', 'kecap manis', 'sawi'],
    steps: ['Rebus mie lalu tiriskan.', 'Tumis bawang putih dan cabai rawit ulek.', 'Orak-arik telur, masukkan mie, sawi, dan kecap manis.']
  },
  {
    id: 'capcay',
    name: 'Cap Cay Kuah Kental',
    icon: '🥘', time: '20 mnt', servings: 3, difficulty: 'Sedang',
    desc: 'Menu oriental sehat dengan sayuran dan potongan bakso gurih.',
    ingredients: ['wortel', 'brokoli', 'bakso', 'bawang putih', 'saus tiram', 'tepung maizena'],
    steps: ['Tumis bawang putih, masukkan bakso dan wortel.', 'Beri air, saus tiram, lalu masukkan brokoli.', 'Kentalkan kuahnya dengan larutan maizena sebelum diangkat.']
  },
  {
    id: 'sayurasem',
    name: 'Sayur Asem Segar',
    icon: '🥣', time: '25 mnt', servings: 4, difficulty: 'Mudah',
    desc: 'Kuliner berkuah asam khas Nusantara penambah nafsu makan.',
    ingredients: ['jagung', 'kacang panjang', 'labu siam', 'bawang merah', 'cabai', 'asam jawa'],
    steps: ['Didihkan air bersama bumbu iris.', 'Masukkan jagung dan labu siam terlebih dahulu.', 'Tambahkan kacang panjang dan air asam jawa. Masak hingga matang.']
  },
  {
    id: 'gadogado',
    name: 'Gado-Gado Siram Simpel',
    icon: '🥗', time: '20 mnt', servings: 2, difficulty: 'Mudah',
    desc: 'Racikan sayur rebus kaya rasa disiram saus kacang leggit.',
    ingredients: ['kentang', 'tahu', 'tempe', 'telur', 'kacang tanah', 'gula merah'],
    steps: ['Rebus telur & kentang. Goreng tahu & tempe.', 'Ulek kacang tanah goreng bersama gula merah, bawang putih, garam, beri air.', 'Tata bahan di piring lalu siram bumbu kacang tersebut.']
  },
  {
    id: 'sotoayam',
    name: 'Soto Ayam Kilat',
    icon: '🍜', time: '40 mnt', servings: 4, difficulty: 'Sedang',
    desc: 'Soto kuning harum aromatik, sedap disajikan saat panas.',
    ingredients: ['ayam', 'bawang putih', 'bawang merah', 'kunyit', 'serai', 'bihun'],
    steps: ['Haluskan bumbu kuning (duo bawang, kunyit) lalu tumis.', 'Rebus ayam bersama serai, masukkan bumbu tumis ke dalamnya.', 'Sajikan kuah soto di atas mangkuk berisi ayam suwir dan bihun.']
  },
  {
    id: 'tempeorek',
    name: 'Tempe Orek Pedas Manis',
    icon: '🟫', time: '20 mnt', servings: 4, difficulty: 'Mudah',
    desc: 'Lauk kering andalan yang awet dan sangat nikmat dengan nasi hangat.',
    ingredients: ['tempe', 'bawang putih', 'bawang merah', 'cabai', 'kecap manis', 'gula merah'],
    steps: ['Potong tempe kecil-kecil lalu goreng kering.', 'Tumis bumbu iris hingga harum, beri kecap manis dan sedikit air gula merah.', 'Masukkan tempe goreng, aduk cepat hingga bumbu meresap kering.']
  },
  {
    id: 'pancake',
    name: 'Pancake Lembut Rumahan',
    icon: '🥞', time: '15 mnt', servings: 2, difficulty: 'Sangat Mudah',
    desc: 'Camilan manis bertekstur empuk, disukai anak-anak untuk sarapan.',
    ingredients: ['tepung terigu', 'telur', 'susu', 'mentega', 'gula'],
    steps: ['Aduk rata terigu, telur, susu cair, dan gula hingga lembut.', 'Panaskan teflon tanpa minyak, tuang satu sendok sayur adonan.', 'Balik jika sudah berlubang kecil-kecil, angkat jika kecokelatan.']
  },
  {
    id: 'bakwan',
    name: 'Bakwan Sayur Crispy',
    icon: '🧆', time: '15 mnt', servings: 5, difficulty: 'Mudah',
    desc: 'Gorengan renyah sejuta umat, pas dinikmati sore hari.',
    ingredients: ['tepung terigu', 'wortel', 'daun bawang', 'bawang putih', 'minyak goreng', 'garam'],
    steps: ['Iris korek api wortel, rajang daun bawang.', 'Campur sayur dengan terigu, bawang putih halus, garam, dan air secukupnya.', 'Goreng sesendok demi sesendok dalam minyak panas hingga kuning keemasan.']
  },
  {
    id: 'ayambakar',
    name: 'Ayam Bakar Kecap Teflon',
    icon: '🍗', time: '35 mnt', servings: 3, difficulty: 'Sedang',
    desc: 'Ayam bakar legit bumbu meresap tanpa perlu arang.',
    ingredients: ['ayam', 'kecap manis', 'bawang putih', 'bawang merah', 'gula merah', 'mentega'],
    steps: ['Ungkep ayam bersama duo bawang halus, sedikit kecap, dan gula merah.', 'Olesi ayam dengan sisa bumbu ungkep dicampur mentega.', 'Panggang di atas teflon hingga kecokelatan eksotis.']
  },
  {
    id: 'perkedelkentang',
    name: 'Perkedel Kentang Padang',
    icon: '🥔', time: '25 mnt', servings: 4, difficulty: 'Mudah',
    desc: 'Lauk pendamping sup yang gurih lembut di dalam garing di luar.',
    ingredients: ['kentang', 'telur', 'bawang putih', 'seledri', 'lada'],
    steps: ['Potong kentang lalu goreng matang, haluskan selagi hangat.', 'Campur adonan kentang dengan seledri cincang, lada, garam, dan kuning telur.', 'Bulatkan adonan, celup ke putih telur kocok, goreng hingga kecokelatan.']
  },
  {
    id: 'sambaladotahu',
    name: 'Tahu Balado Pedas',
    icon: '🌶️', time: '15 mnt', servings: 3, difficulty: 'Mudah',
    desc: 'Lauk sederhana bernuansa pedas gurih khas Minang.',
    ingredients: ['tahu', 'cabai', 'bawang merah', 'bawang putih', 'tomat', 'minyak goreng'],
    steps: ['Potong tahu kotak-kotak lalu goreng berkulit.', 'Haluskan kasar cabai, duo bawang, dan tomat lalu tumis.', 'Masukkan tahu goreng, aduk rata dengan sambal balado bumbui garam gula.']
  },
  {
    id: 'ayamsausmentega',
    name: 'Ayam Goreng Saus Mentega',
    icon: '🍲', time: '25 mnt', servings: 3, difficulty: 'Sedang',
    desc: 'Olahan ayam gurih wangi mentega dengan balutan saus kental manis asin.',
    ingredients: ['ayam', 'mentega', 'bawang putih', 'kecap manis', 'saus tiram'],
    steps: ['Goreng ayam hingga matang lalu sisihkan.', 'Tumis bawang putih cincang menggunakan mentega dalam jumlah cukup banyak.', 'Masukkan saus tiram, kecap manis, garam, aduk rata bersama ayam goreng.']
  }
];

/* ═══════════════════════════════════════════════════════
   TAB ENGINE NAVIGATION
══════════════════════════════════════════════════════════ */
function switchTab(tab) {
  ['ingredients', 'schedule', 'shopping'].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle('active', t === tab);
    document.getElementById(`panel-${t}`).classList.toggle('active', t === tab);
  });
  
  if (tab === 'shopping') renderShoppingList();
  if (tab === 'schedule') renderScheduleTab();
}

function updateBadges() {
  const iBadge = document.getElementById('badge-ingredients');
  const sBadge = document.getElementById('badge-shopping');
  
  iBadge.textContent = ingredients.length;
  iBadge.dataset.count = ingredients.length;
  sBadge.textContent = shoppingList.length;
  sBadge.dataset.count = shoppingList.length;
}

/* ═══════════════════════════════════════════════════════
   TAB 1: INGREDIENTS CORE ENGINE
══════════════════════════════════════════════════════════ */
function generateRecipe(ingredientList) {
  const norm = s => s.toLowerCase().replace(/[^a-z ]/g, '').trim();
  const userNorm = ingredientList.map(norm);

  function userHas(recipeIng) {
    const rn = norm(recipeIng);
    return userNorm.some(u => u.includes(rn) || rn.includes(u));
  }

  const results = RECIPE_DB.map(recipe => {
    const have = recipe.ingredients.filter(ing => userHas(ing));
    const need = recipe.ingredients.filter(ing => !userHas(ing));
    const matchPct = Math.round((have.length / recipe.ingredients.length) * 100);
    return { ...recipe, have, need, matchPct };
  })
  .filter(r => r.matchPct >= 20)
  .sort((a, b) => b.matchPct - a.matchPct);

  return results;
}

function renderIngredientsChips() {
  const list = document.getElementById('ingredientList');
  const counter = document.getElementById('counter');
  const suggestBtn = document.getElementById('suggestBtn');

  counter.textContent = ingredients.length;
  suggestBtn.disabled = ingredients.length === 0;
  updateBadges();

  if (ingredients.length === 0) {
    list.innerHTML = '<span class="empty-hint">Belum ada bahan yang ditambahkan.</span>';
    return;
  }
  
  list.innerHTML = ingredients.map((ing, idx) => `
    <span class="chip">
      <span class="chip-name">${escapeHtml(ing)}</span>
      <button class="chip-del" onclick="removeIngredient(${idx})">✕</button>
    </span>`).join('');
}

async function addIngredient() {
  const input = document.getElementById('ingredientInput');
  const val = input.value.trim();
  if (!val) { input.focus(); return; }

  if (ingredients.map(i => i.toLowerCase()).includes(val.toLowerCase())) {
    showToast('⚠️ Bahan sudah ada di daftar');
    return;
  }
  
  const cap = val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
  
  // Kirim data ke MySQL MariaDB via POST request
  const success = await syncDataToDatabase('addIngredient', { name: cap });
  if (success) {
    input.value = '';
    input.focus();
    showToast(`✅ "${cap}" masuk MariaDB Server!`);
  }
}

async function removeIngredient(idx) {
  const name = ingredients[idx];
  
  const success = await syncDataToDatabase('removeIngredient', { name: name });
  if (success) {
    showToast(`🗑 "${name}" dihapus dari server`);
  }
}

async function clearAll() {
  if (!ingredients.length) return;
  if (!confirm('Hapus semua bahan dari daftar kulkas server?')) return;
  
  const success = await syncDataToDatabase('clearAllIngredients');
  if (success) {
    document.getElementById('recipePlaceholder').style.display = '';
    document.getElementById('recipeResults').style.display = 'none';
    showToast('🗑 Kulkas server dikosongkan');
  }
}

function handleSuggest() {
  if (!ingredients.length) return;
  const placeholder = document.getElementById('recipePlaceholder');
  const results = document.getElementById('recipeResults');

  placeholder.style.display = 'none';
  results.style.display = 'block';
  results.innerHTML = `
    <div class="skeleton-wrap">
      <div class="skeleton sk-title"></div>
      <div class="skeleton sk-line"></div>
      <div class="skeleton sk-line"></div>
    </div>`;

  setTimeout(() => {
    const found = generateRecipe(ingredients);
    renderRecipesList(found, results);
  }, 700);
}

function renderRecipesList(found, container) {
  if (found.length === 0) {
    container.innerHTML = `<div class="empty-hint" style="text-align:center; padding: 20px;">Tidak ada resep yang mendekati bahanmu. Coba masukkan bahan utama dasar seperti telur, ayam, atau wortel.</div>`;
    return;
  }

  container.innerHTML = found.map((r, idx) => {
    const barColor = r.matchPct >= 70 ? 'var(--sage)' : r.matchPct >= 40 ? 'var(--accent-soft)' : '#c47c2a';
    
    const haveTags = r.have.map(ing => `<span class="i-tag match">✓ ${escapeHtml(ing)}</span>`).join('');
    const needTags = r.need.map(ing => {
      const inCart = shoppingList.some(s => s.name.toLowerCase() === ing.toLowerCase());
      return `
        <span style="display:inline-flex; align-items:center; gap:4px; margin:2px 0;">
          <span class="i-tag missing">✕ ${escapeHtml(ing)}</span>
          <button class="btn-add-cart ${inCart ? 'added' : ''}" onclick="addSingleToCart('${escapeHtml(ing)}','${escapeHtml(r.name)}',this)">
            ${inCart ? '✓ Di List' : '+ Beli'}
          </button>
        </span>`;
    }).join('') || '<span style="color:var(--sage); font-size:0.8rem;">🎉 Semua bahan lengkap!</span>';

    const stepsHtml = r.steps.map((st, i) => `<li><span class="step-num">${i+1}</span><span>${escapeHtml(st)}</span></li>`).join('');

    return `
      <div class="recipe-card" style="margin-bottom:15px;">
        <div class="recipe-card-header">
          <span>${r.icon}</span>
          <h3>${escapeHtml(r.name)}</h3>
          <span class="recipe-match-badge">${r.matchPct}% bahan ada</span>
        </div>
        <div class="recipe-card-body">
          <div class="recipe-meta">
            <span>⏱ ${r.time}</span> <span>👤 ${r.servings} porsi</span> <span>📊 ${r.difficulty}</span>
          </div>
          <div class="match-bar-wrap">
            <div class="match-bar-track"><div class="match-bar-fill" style="width:${r.matchPct}%; background:${barColor}"></div></div>
          </div>
          <p class="recipe-desc">${escapeHtml(r.desc)}</p>
          <div class="ing-group-label have">Bahan Dimiliki (${r.have.length})</div>
          <div class="ingredient-tags">${haveTags}</div>
          <div class="ing-group-label need">Bahan Kurang (${r.need.length}) — *Klik +Beli untuk mencatat*</div>
          <div class="ingredient-tags">${needTags}</div>
          <div class="ing-group-label have" style="margin-top:12px;">Langkah Pembuatan</div>
          <ul class="steps-list">${stepsHtml}</ul>
        </div>
      </div>`;
  }).join('');
}

/* ═══════════════════════════════════════════════════════
   TAB 2: FEATURE DRAG & DROP MEAL PREP SCHEDULE
══════════════════════════════════════════════════════════ */
function renderScheduleTab() {
  const pool = document.getElementById('recipePool');
  pool.innerHTML = RECIPE_DB.map(r => `
    <div class="draggable-recipe" 
         draggable="true" 
         ondragstart="handleDragStart(event)" 
         data-recipe-id="${r.id}">
      <span>${r.icon}</span> ${escapeHtml(r.name)}
    </div>
  `).join('');

  const grid = document.getElementById('scheduleGrid');
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  
  grid.innerHTML = days.map(day => {
    const daySchedule = mealSchedule[day] || [];
    const listItems = daySchedule.map((recipeId) => {
      const foundRec = RECIPE_DB.find(rc => rc.id === recipeId);
      if(!foundRec) return '';
      return `
        <span class="scheduled-item">
          <span>${foundRec.icon}</span> ${escapeHtml(foundRec.name)}
          <button class="btn-remove-scheduled" onclick="removeScheduledRecipe('${day}', '${recipeId}')">✕</button>
        </span>`;
    }).join('');

    return `
      <div class="day-card" 
           ondragover="handleDragOver(event)" 
           ondragleave="handleDragLeave(event)" 
           ondrop="handleDrop(event, '${day}')">
        <div class="day-label">${day}</div>
        <div class="day-dropzone">
          ${listItems ? listItems : '<span class="dz-hint">Drop resep di sini...</span>'}
        </div>
      </div>`;
  }).join('');
}

function handleDragStart(ev) {
  ev.dataTransfer.setData("text/plain", ev.target.dataset.recipeId);
}

function handleDragOver(ev) {
  ev.preventDefault();
  ev.currentTarget.classList.add('drag-over');
}

function handleDragLeave(ev) {
  ev.currentTarget.classList.remove('drag-over');
}

async function handleDrop(ev, day) {
  ev.preventDefault();
  ev.currentTarget.classList.remove('drag-over');
  const recipeId = ev.dataTransfer.getData("text/plain");
  
  if (!recipeId) return;
  
  const recipe = RECIPE_DB.find(r => r.id === recipeId);
  if (recipe) {
    const matchAnalysis = generateRecipe(ingredients);
    const specificAnalysis = matchAnalysis.find(ma => ma.id === recipeId);
    
    // Cari daftar barang yang kurang di kulkas
    const missingItems = specificAnalysis ? specificAnalysis.need : recipe.ingredients;
    const itemsToCart = [];

    missingItems.forEach(ing => {
      const alreadyInCart = shoppingList.some(s => s.name.toLowerCase() === ing.toLowerCase());
      if (!alreadyInCart) {
        itemsToCart.push(ing);
      }
    });

    // Bundling data jadwal baru & otomatisasi shopping list untuk dikirim sekaligus ke MariaDB
    const success = await syncDataToDatabase('addRecipeToSchedule', {
      day: day,
      recipeId: recipeId,
      shoppingItems: itemsToCart
    });

    if (success) {
      if(itemsToCart.length > 0) {
        showToast(`📅 Masuk jadwal ${day}! ${itemsToCart.length} bahan kurang otomatis masuk MariaDB Shopping List 🛒`);
      } else {
        showToast(`📅 Masuk jadwal ${day}! Semua bahan sudah lengkap di kulkas 🎉`);
      }
    }
  }
}

async function removeScheduledRecipe(day, recipeId) {
  const success = await syncDataToDatabase('removeRecipeFromSchedule', { day: day, recipeId: recipeId });
  if (success) {
    showToast(`🗑 Menu dihapus dari hari ${day}`);
  }
}

/* ═══════════════════════════════════════════════════════
   TAB 3: SHOPPING LIST CONTROLLER
══════════════════════════════════════════════════════════ */
async function addSingleToCart(name, source, btnEl) {
  const already = shoppingList.some(i => i.name.toLowerCase() === name.toLowerCase());
  if (already) {
    showToast('⚠️ Item sudah berada di daftar belanjaan');
    return;
  }

  const success = await syncDataToDatabase('addShoppingItem', { name: name, source: source });
  if (success) {
    if (btnEl) {
      btnEl.classList.add('added');
      btnEl.textContent = '✓ Di List';
    }
    showToast(`🛒 "${name}" dicatat ke list belanja DB.`);
  }
}

async function toggleShoppingItem(id) {
  const item = shoppingList.find(i => i.id == id);
  if (item) {
    const newBoughtState = !item.bought;
    await syncDataToDatabase('toggleShoppingItem', { id: id, bought: newBoughtState ? 1 : 0 });
  }
}

async function deleteShoppingItem(id) {
  const success = await syncDataToDatabase('deleteShoppingItem', { id: id });
  if (success) {
    showToast('🗑 Belanjaan dihapus');
  }
}

async function clearBought() {
  const hasBoughtItems = shoppingList.some(i => i.bought);
  if (!hasBoughtItems) {
    showToast('Belum ada belanjaan tercentang yang selesai.');
    return;
  }

  const success = await syncDataToDatabase('clearBoughtShoppingItems');
  if (success) {
    showToast('✅ Pembersihan berhasil');
  }
}

async function clearShoppingList() {
  if(!shoppingList.length) return;
  if(!confirm('Hapus seluruh daftar belanja?')) return;

  const success = await syncDataToDatabase('clearAllShoppingList');
  if (success) {
    showToast('🗑 Daftar belanja dikosongkan');
  }
}

function renderShoppingList() {
  const ul = document.getElementById('slList');
  const progTxt = document.getElementById('slProgressText');
  const progBar = document.getElementById('slProgressBar');
  updateBadges();

  const total = shoppingList.length;
  // Handler fleksibel untuk type data boolean atau bit/tinyint dari MySQL (true / 1)
  const bought = shoppingList.filter(i => i.bought == true || i.bought == 1).length;
  const pct = total ? Math.round((bought / total) * 100) : 0;

  progTxt.innerHTML = total 
    ? `<strong>${bought}</strong> dari <strong>${total}</strong> barang dibeli (${pct}%)` 
    : '0 item catatan belanja';
  progBar.style.width = pct + '%';

  if (total === 0) {
    ul.innerHTML = `
      <div class="sl-empty">
        <span class="sl-empty-icon">🛒</span>
        <p>Catatan belanjamu kosong.<br>Bahan yang kurang akan otomatis terkumpul di sini saat kamu melakukan <strong>Drag Menu Resep ke Jadwal</strong>!</p>
      </div>`;
    return;
  }

  const sortedList = [...shoppingList].sort((a,b) => a.bought - b.bought);

  ul.innerHTML = sortedList.map(item => {
    const isChecked = item.bought == true || item.bought == 1 ? 'checked' : '';
    const isBoughtClass = item.bought == true || item.bought == 1 ? 'bought' : '';
    
    return `
      <li class="sl-item ${isBoughtClass}">
        <input type="checkbox" class="sl-check" ${isChecked} onchange="toggleShoppingItem(${item.id})" />
        <span class="sl-name">${escapeHtml(item.name)}</span>
        <span class="sl-source">${escapeHtml(item.source)}</span>
        <button class="sl-del" onclick="deleteShoppingItem(${item.id})">✕</button>
      </li>`;
  }).join('');
}

/* ═══════════════════════════════════════════════════════
   TAMBAHAN LOGIKA FITUR BARU 
══════════════════════════════════════════════════════════ */

function copyShoppingListToClipboard() {
  const pendingItems = shoppingList.filter(item => !(item.bought == true || item.bought == 1));

  if (pendingItems.length === 0) {
    showToast('⚠️ Gagal salin, catatan belanjaan lo kosong bro!');
    return;
  }

  let textResult = `🛒 *DAFTAR BELANJAAN GROCERY GENIE* 🛒\n`;
  textResult += `Dicatat pada: ${new Date().toLocaleDateString('id-ID')}\n`;
  textResult += `───────────────────────\n`;
  
  pendingItems.forEach((item, index) => {
    textResult += `${index + 1}. [ ] ${item.name} (${item.source})\n`;
  });
  
  textResult += `───────────────────────\n`;
  textResult += `Generated by Grocery Genie ✨`;

  navigator.clipboard.writeText(textResult)
    .then(() => {
      showToast('📋 Catatan belanja berhasil disalin! Siap di-share ke WA.');
    })
    .catch(err => {
      console.error('Gagal menyalin teks: ', err);
      showToast('❌ Browser lo memblokir izin akses clipboard.');
    });
}

async function resetWholeSchedule() {
  const hasContent = Object.values(mealSchedule).some(arr => arr && arr.length > 0);
  if (!hasContent) {
    showToast('📅 Jadwal mingguan emang udah kosong bro.');
    return;
  }

  if (!confirm('Apakah lo yakin mau mengosongkan seluruh jadwal masak seminggu ini?')) return;

  const success = await syncDataToDatabase('resetWholeSchedule');
  if (success) {
    showToast('🔄 Seluruh agenda masak seminggu berhasil direset!');
  }
}

/* ═══════════════════════════════════════════════════════
   UTILS & SETUP GLOBAL INITIALIZATION
══════════════════════════════════════════════════════════ */
function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

document.getElementById('ingredientInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addIngredient();
});

// INITIAL LOADING: Ambil data dari MariaDB CentOS pas halaman pertama dibuka
document.addEventListener('DOMContentLoaded', () => {
  loadDataFromDatabase();
});