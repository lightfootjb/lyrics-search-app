// Selectors
const form = document.getElementById('form'); 
const search = document.getElementById('search'); 
const result = document.getElementById('result'); 
const more = document.getElementById('more'); 
const clearBtn = document.getElementById('clear'); 
const recentContainer = document.getElementById('recent-searches'); 

const apiURL = 'https://api.lyrics.ovh'; 
const RECENT_KEY = 'recentSearches'; 

// Error message box
function showError(message) {
  result.innerHTML = '';
  more.innerHTML = '';
  const p = document.createElement('p');
  p.textContent = message;
  result.appendChild(p);
}

// Search songs (API)
async function searchSongs(term) {
  result.innerHTML = '<p>Loading...</p>'; 
  more.innerHTML = '';

  try {
    const res = await fetch(`${apiURL}/suggest/${encodeURIComponent(term)}`);
    if (!res.ok) throw new Error('Bad response');

    const data = await res.json();
    showDataSafe(data);
    saveRecentSearch(term); // new
    renderRecentSearches(); // new
  } catch (err) {
    showError('Search failed'); 
  }
}

// Pagination request
async function getMoreSongs(url) {
  result.innerHTML = '<p>Loading...</p>';

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Bad response');

    const data = await res.json();
    showDataSafe(data);
  } catch (err) {
    showError('Load failed'); // error
  }
}

// Render results
function showDataSafe(lyrics) {
  result.innerHTML = '';
  more.innerHTML = '';

  const searchTerm = search.value.trim();

  if (!lyrics.data || lyrics.data.length === 0) {
    const h2 = document.createElement('h2');
    h2.textContent = `No results for "${searchTerm}"`;
    result.appendChild(h2);
    return;
  }

  if (searchTerm) {
    const h2 = document.createElement('h2');
    h2.textContent = `Results for "${searchTerm}"`;
    result.appendChild(h2);
  }

  const ul = document.createElement('ul');
  ul.className = 'songs';

  lyrics.data.forEach((song) => {
    const li = document.createElement('li');

    const left = document.createElement('div');
    left.className = 'song-main'; 

    if (song.album && song.album.cover_small) {
      const img = document.createElement('img');
      img.src = song.album.cover_small;
      img.className = 'album-cover'; // new
      left.appendChild(img);
    }

    const span = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = song.artist.name;
    span.appendChild(strong);
    span.append(` - ${song.title}`);
    left.appendChild(span);

    li.appendChild(left);

    const btns = document.createElement('div');
    btns.className = 'button-group';

    const lyricsBtn = document.createElement('button');
    lyricsBtn.className = 'btn';
    lyricsBtn.textContent = 'Lyrics';
    lyricsBtn.dataset.artist = song.artist.name;
    lyricsBtn.dataset.songtitle = song.title;
    btns.appendChild(lyricsBtn);

    if (song.preview) {
      const preview = document.createElement('button');
      preview.className = 'btn btn-small';
      preview.textContent = 'Preview'; // audio preview
      const audio = new Audio(song.preview);
      preview.onclick = () => {
        audio.currentTime = 0;
        audio.play();
      };
      btns.appendChild(preview);
    }

    li.appendChild(btns);
    ul.appendChild(li);
  });

  result.appendChild(ul);

  if (lyrics.prev) {
    const prev = document.createElement('button');
    prev.className = 'btn';
    prev.textContent = 'Prev';
    prev.onclick = () => getMoreSongs(lyrics.prev);
    more.appendChild(prev);
  }

  if (lyrics.next) {
    const next = document.createElement('button');
    next.className = 'btn';
    next.textContent = 'Next';
    next.onclick = () => getMoreSongs(lyrics.next);
    more.appendChild(next);
  }
}

// Lyrics request
async function getLyricsSafe(artist, songTitle) {
  result.innerHTML = '<p>Loading lyrics...</p>';
  more.innerHTML = '';

  try {
    const res = await fetch(
      `${apiURL}/v1/${encodeURIComponent(artist)}/${encodeURIComponent(songTitle)}`
    );
    if (!res.ok) throw new Error('Bad response');

    const data = await res.json();
    result.innerHTML = '';

    if (data.error) {
      showError(data.error);
      return;
    }

    const h2 = document.createElement('h2');
    h2.innerHTML = `<strong>${artist}</strong> - ${songTitle}`;
    result.appendChild(h2);

    const span = document.createElement('span');
    span.className = 'lyrics';
    span.innerHTML = data.lyrics.replace(/\r?\n/g, '<br>');
    result.appendChild(span);
  } catch (err) {
    showError('Lyrics failed');
  }
}

// Listens for lyrics button
result.onclick = (e) => {
  const btn = e.target;
  if (btn.tagName === 'BUTTON' && btn.dataset.artist) {
    getLyricsSafe(btn.dataset.artist, btn.dataset.songtitle);
  }
};

// Save search term
function saveRecentSearch(term) {
  let recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  recent = [term, ...recent.filter((t) => t !== term)].slice(0, 5); // new
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
}

// Render recent searches
function renderRecentSearches() {
  recentContainer.innerHTML = '';
  const recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  if (!recent.length) return;

  const wrap = document.createElement('div');
  wrap.className = 'recent-searches-buttons'; // layout

  recent.forEach((term) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-small';
    btn.textContent = term;
    btn.onclick = () => {
      search.value = term;
      searchSongs(term);
    };
    wrap.appendChild(btn);
  });

  recentContainer.appendChild(wrap);
}

// Clear button
clearBtn.onclick = () => {
  result.innerHTML = '<p>Results will be displayed here</p>';
  more.innerHTML = '';
  search.value = '';
};

// Form submission
form.onsubmit = (e) => {
  e.preventDefault();
  const term = search.value.trim();
  if (!term) return alert('Enter a search term');
  searchSongs(term);
};

// Load recent searches on start
renderRecentSearches(); // new
