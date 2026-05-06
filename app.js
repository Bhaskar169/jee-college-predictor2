// JEE College Predictor - Application Logic
// Based on JoSAA 2025 Counselling Data

const stateMap = {
  "Andhra Pradesh":"Andhra Pradesh","Arunachal Pradesh":"Arunachal Pradesh","Assam":"Assam",
  "Bihar":"Bihar","Chhattisgarh":"Chhattisgarh","Delhi":"Delhi","Goa":"Goa",
  "Gujarat":"Gujarat","Haryana":"Haryana","Himachal Pradesh":"Himachal Pradesh",
  "Jammu and Kashmir":"Jammu and Kashmir","Jharkhand":"Jharkhand","Karnataka":"Karnataka",
  "Kerala":"Kerala","Madhya Pradesh":"Madhya Pradesh","Maharashtra":"Maharashtra",
  "Manipur":"Manipur","Meghalaya":"Meghalaya","Mizoram":"Mizoram","Nagaland":"Nagaland",
  "Odisha":"Odisha","Punjab":"Punjab","Rajasthan":"Rajasthan","Sikkim":"Sikkim",
  "Tamil Nadu":"Tamil Nadu","Telangana":"Telangana","Tripura":"Tripura",
  "Uttar Pradesh":"Uttar Pradesh","Uttarakhand":"Uttarakhand","West Bengal":"West Bengal",
  "Chandigarh":"Chandigarh","Puducherry":"Puducherry","Ladakh":"Ladakh",
  "Andaman and Nicobar":"Andaman and Nicobar","Dadra and Nagar Haveli":"Dadra and Nagar Haveli",
  "Lakshadweep":"Lakshadweep"
};

let currentResults = [];
let currentSort = { key: 'closingRank', dir: 'asc' };

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('predictorForm');
  const searchInput = document.getElementById('searchResults');
  const sortSelect = document.getElementById('sortBy');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    predictColleges();
  });

  if (searchInput) searchInput.addEventListener('input', filterDisplayedResults);
  if (sortSelect) sortSelect.addEventListener('change', () => {
    currentSort.key = sortSelect.value;
    sortAndDisplay();
  });
});

function predictColleges() {
  const rank = parseInt(document.getElementById('rankInput').value);
  const category = document.getElementById('category').value;
  const gender = document.getElementById('gender').value;
  const homeState = document.getElementById('homeState').value;

  // Get selected institute types
  const types = [];
  document.querySelectorAll('input[name="instType"]:checked').forEach(cb => types.push(cb.value));
  if (types.length === 0) { alert('Please select at least one institute type'); return; }

  if (!rank || !category || !gender || !homeState) {
    alert('Please fill in all required fields'); return;
  }

  let results = [];

  JOSAA_DATA.forEach(entry => {
    // Filter by institute type
    if (!types.includes(entry.type)) return;

    // Filter by gender
    if (entry.gender === 'Female-Only' && gender !== 'Female') return;

    // Filter by quota for NITs/IIITs/GFTIs
    if (entry.type !== 'IIT') {
      if (entry.quota === 'HS' && entry.state !== homeState) return;
      if (entry.quota === 'OS' && entry.state === homeState) return;
    }

    // Check category match strictly (no fallback to General seats)
    if (entry.category !== category) return;

    const compareRank = rank;

    // Check if rank qualifies (with 5% buffer for risky)
    const buffer = Math.ceil(entry.closingRank * 1.05);
    if (compareRank > buffer) return;

    // Calculate chances
    let chance;
    const ratio = compareRank / entry.closingRank;
    if (ratio <= 0.8) chance = 'Safe';
    else if (ratio <= 1.0) chance = 'Moderate';
    else chance = 'Risky';

    results.push({
      institute: entry.institute,
      branch: entry.program || entry.branch,
      type: entry.type,
      quota: entry.quota,
      category: entry.category,
      gender: entry.gender,
      openingRank: entry.openingRank,
      closingRank: entry.closingRank,
      chance: chance,
      yourRank: compareRank
    });
  });

  currentResults = results;
  displayResults();
  document.getElementById('resultsSection').classList.add('active');
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function displayResults() {
  sortResults();
  updateStats();
  renderTable(currentResults);
}

function sortResults() {
  const key = currentSort.key;
  const dir = currentSort.dir;
  currentResults.sort((a, b) => {
    let va = a[key], vb = b[key];
    if (typeof va === 'string') va = va.toLowerCase();
    if (typeof vb === 'string') vb = vb.toLowerCase();
    if (key === 'chance') {
      const order = { 'Safe': 0, 'Moderate': 1, 'Risky': 2 };
      va = order[a.chance]; vb = order[b.chance];
    }
    if (va < vb) return dir === 'asc' ? -1 : 1;
    if (va > vb) return dir === 'asc' ? 1 : -1;
    return 0;
  });
}

function sortAndDisplay() {
  displayResults();
  filterDisplayedResults();
}

function updateStats() {
  const total = currentResults.length;
  const safe = currentResults.filter(r => r.chance === 'Safe').length;
  const iiitCount = currentResults.filter(r => r.type === 'IIIT').length;
  const nitCount = currentResults.filter(r => r.type === 'NIT').length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statSafe').textContent = safe;
  document.getElementById('statIIIT').textContent = iiitCount;
  document.getElementById('statNIT').textContent = nitCount;
  document.getElementById('resultsCount').innerHTML = `Showing <span>${total}</span> matching colleges`;
}

function renderTable(data) {
  const tbody = document.getElementById('resultsBody');
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="no-results">
      <div class="icon">🔍</div>
      <h3>No colleges found</h3>
      <p>Try adjusting your rank or filters</p>
    </div></td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(r => {
    const typeBadge = `badge-${r.type.toLowerCase()}`;
    const chanceClass = `chance-${r.chance.toLowerCase()}`;
    const chanceIcon = r.chance === 'Safe' ? '✅' : r.chance === 'Moderate' ? '⚠️' : '🔴';
    return `<tr>
      <td><span class="institute-name">${r.institute}</span><span class="institute-type-badge ${typeBadge}">${r.type}</span></td>
      <td>${r.branch}</td>
      <td>${r.quota}</td>
      <td>${r.category}</td>
      <td>${r.gender}</td>
      <td>${r.openingRank.toLocaleString()}</td>
      <td>${r.closingRank.toLocaleString()}</td>
      <td><span class="chance-badge ${chanceClass}">${chanceIcon} ${r.chance}</span></td>
    </tr>`;
  }).join('');
}

function filterDisplayedResults() {
  const query = (document.getElementById('searchResults')?.value || '').toLowerCase();
  if (!query) {
    renderTable(currentResults);
    document.getElementById('resultsCount').innerHTML = `Showing <span>${currentResults.length}</span> matching colleges`;
    return;
  }
  const filtered = currentResults.filter(r =>
    r.institute.toLowerCase().includes(query) ||
    r.branch.toLowerCase().includes(query) ||
    r.type.toLowerCase().includes(query)
  );
  renderTable(filtered);
  document.getElementById('resultsCount').innerHTML = `Showing <span>${filtered.length}</span> of ${currentResults.length} matching colleges`;
}

function sortByColumn(key) {
  if (currentSort.key === key) {
    currentSort.dir = currentSort.dir === 'asc' ? 'desc' : 'asc';
  } else {
    currentSort.key = key;
    currentSort.dir = 'asc';
  }
  document.getElementById('sortBy').value = key;
  sortAndDisplay();
}
