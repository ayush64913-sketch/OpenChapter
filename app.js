const books = [
  { title: "The Secret Garden", author: "Frances Hodgson Burnett", genre: "Fiction", category: "Children's", chapters: 12, length: "4.5 hrs", cover: "cover-secret", symbol: "✿", description: "A lonely girl discovers a hidden garden and the quiet magic of new beginnings.", featured: true },
  { title: "Anne of Green Gables", author: "L. M. Montgomery", genre: "Fiction", category: "Children's", chapters: 18, length: "6 hrs", cover: "cover-anne", symbol: "❀", description: "Join spirited Anne as she finds family, friendship, and a place to call home.", featured: true },
  { title: "Poems of the Open Road", author: "Various authors", genre: "Poetry", category: "Poetry", chapters: 8, length: "2 hrs", cover: "cover-poems", symbol: "✧", description: "A thoughtful collection of poems about travel, nature, and finding your way.", featured: true },
  { title: "A Walk in the Woods", author: "Eleanor James", genre: "Biography", category: "Biography", chapters: 10, length: "3.5 hrs", cover: "cover-journey", symbol: "☼", description: "One woman's warm and witty account of beginning again in the great outdoors.", featured: true },
  { title: "The Wonder of Small Things", author: "Mira Bell", genre: "Fiction", category: "Fiction", chapters: 14, length: "5 hrs", cover: "cover-wonder", symbol: "✧", description: "A gentle story of neighborhood kindness and the little moments that connect us.", featured: true },
  { title: "The Garden of Stars", author: "Samuel Reed", genre: "Fiction", category: "Fiction", chapters: 9, length: "3 hrs", cover: "cover-garden", symbol: "✦", description: "A curious child, a night sky, and a grandparent's stories under the stars.", featured: true },
];

const viewNames = {
  overview: "Overview",
  discover: "Find a book",
  recordings: "My recordings",
  library: "Listening library",
  reservations: "Chapter reservations",
  help: "Help & guidance",
};

const navigationItems = [
  { view: "overview", icon: "⌂", label: "Overview" },
  { view: "discover", icon: "⌕", label: "Find a book", count: books.length },
  { view: "recordings", icon: "◉", label: "My recordings" },
  { view: "library", icon: "▤", label: "Listening library" },
  { view: "reservations", icon: "✓", label: "Chapter reservations" },
];
document.getElementById("workspaceNav").innerHTML = navigationItems.map((item) => `
  <button class="nav-link${item.view === "overview" ? " active" : ""}" data-view="${item.view}"${item.view === "overview" ? ' aria-current="page"' : ""}>
    <span class="nav-icon" aria-hidden="true">${item.icon}</span><span>${item.label}</span>${item.count ? `<span class="nav-count">${item.count}</span>` : ""}
  </button>`).join("");

const panels = [...document.querySelectorAll(".view-panel")];
const navButtons = [...document.querySelectorAll("[data-view]")];
const toastRegion = document.getElementById("toastRegion");
const recordingDialog = document.getElementById("recordingDialog");
const infoDialog = document.getElementById("infoDialog");
let activeFilter = "All";
let recordingSeconds = 0;
let recordingInterval = null;
let recordingStarted = false;
let recordingPaused = false;
let activeUtterance = null;
let reviewIsPlaying = false;

document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
}).format(new Date()).toUpperCase();

function showView(view) {
  if (!viewNames[view]) return;
  panels.forEach((panel) => panel.classList.toggle("hidden", panel.id !== `${view}View`));
  document.getElementById("breadcrumbCurrent").textContent = viewNames[view];
  document.querySelectorAll(".nav-link[data-view]").forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.view) showView(button.dataset.view);
  });
});

function toast(message, error = false) {
  const item = document.createElement("div");
  item.className = `toast${error ? " error" : ""}`;
  item.textContent = message;
  toastRegion.append(item);
  window.setTimeout(() => item.remove(), 3600);
}

function bookCover(book, extraClass = "") {
  return `<div class="discover-cover ${book.cover} ${extraClass}" aria-hidden="true"><span class="cover-symbol">${book.symbol}</span></div>`;
}

function featuredBookCard(book) {
  return `<article class="featured-book">
    <div class="book-cover ${book.cover}" aria-hidden="true">${book.symbol}</div>
    <div class="book-info"><strong>${book.title}</strong><small>by ${book.author}</small>
      <div class="book-meta"><span>◷ &nbsp;${book.length}</span><span>▤ &nbsp;${book.chapters} chapters</span></div>
    </div><button class="book-action" data-join="${book.title}">Join project</button>
  </article>`;
}

document.getElementById("featuredBooks").innerHTML = books.slice(0, 3).map(featuredBookCard).join("");

function renderDiscover() {
  const query = document.getElementById("bookSearch").value.trim().toLowerCase();
  const sortBy = document.getElementById("sortBooks").value;
  let matches = books.filter((book) => {
    const genreMatch = activeFilter === "All" || book.genre === activeFilter || book.category === activeFilter;
    const textMatch = `${book.title} ${book.author} ${book.genre} ${book.description}`.toLowerCase().includes(query);
    return genreMatch && textMatch;
  });
  if (sortBy === "shortest") matches = matches.slice().sort((a, b) => parseFloat(a.length) - parseFloat(b.length));
  if (sortBy === "chapters") matches = matches.slice().sort((a, b) => b.chapters - a.chapters);
  document.getElementById("discoverBooks").innerHTML = matches.map((book) => `
    <article class="discover-card">
      ${bookCover(book)}
      <div class="discover-card-body">
        <span class="discover-genre">${book.genre}</span><h3>${book.title}</h3>
        <p class="discover-author">by ${book.author}</p>
        <p class="discover-description">${book.description}</p>
        <div class="discover-card-footer"><div class="discover-facts"><span>◷ ${book.length}</span><span>▤ ${book.chapters} ch.</span></div><button class="discover-join" data-join="${book.title}">Join project →</button></div>
      </div>
    </article>`).join("");
  document.getElementById("resultsCount").textContent = `${matches.length} ${matches.length === 1 ? "book" : "books"}`;
  document.getElementById("discoverBooks").classList.toggle("hidden", matches.length === 0);
  document.getElementById("emptyState").classList.toggle("hidden", matches.length !== 0);
}

document.getElementById("bookSearch").addEventListener("input", renderDiscover);
document.getElementById("sortBooks").addEventListener("change", renderDiscover);
document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    activeFilter = chip.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((other) => {
      const selected = other === chip;
      other.classList.toggle("selected", selected);
      other.setAttribute("aria-pressed", String(selected));
    });
    renderDiscover();
  });
});
renderDiscover();

document.getElementById("libraryBooks").innerHTML = books.map((book) => `
  <article class="library-card" aria-label="${book.title}, narrated sample">
    ${bookCover(book)}
    <div class="discover-card-body">
      <span class="discover-genre">${book.genre}</span><h3>${book.title}</h3>
      <p class="discover-author">by ${book.author}</p>
      <p class="library-description">${book.description}</p>
      <button class="listen-button" type="button" data-listen="${book.title}" aria-label="Listen to a spoken sample of ${book.title}">▶ &nbsp; Listen to sample</button>
    </div>
  </article>`).join("");

const reservationBooks = [
  { title: "Foundations of Biology", chapters: 12, claimed: { 3: "Jordan Lee", 7: "Sam Rivera" } },
  { title: "A World History Reader", chapters: 18, claimed: { 2: "Taylor Kim" } },
  { title: "Introduction to Statistics", chapters: 8, claimed: {} },
];

function renderReservations() {
  document.getElementById("reservationBoard").innerHTML = reservationBooks.map((book, bookIndex) => `
    <article class="reservation-card">
      <div class="reservation-heading"><div><p class="section-kicker">TEXTBOOK PROJECT</p><h2>${book.title}</h2></div><span>${book.chapters} chapters</span></div>
      <ul class="chapter-list" aria-label="Chapters in ${book.title}">
        ${Array.from({ length: book.chapters }, (_, chapterIndex) => {
          const chapter = chapterIndex + 1;
          const volunteer = book.claimed[chapter];
          const claimedByMe = volunteer === "Alex Morgan";
          return `<li class="chapter-row">
            <span class="chapter-name">Chapter ${chapter}</span>
            <span class="chapter-state${volunteer ? " is-claimed" : ""}">${volunteer ? (claimedByMe ? "Claimed by you" : `Claimed by ${volunteer}`) : "Available"}</span>
            <button class="chapter-action" type="button" data-reserve="${bookIndex}:${chapter}" ${volunteer && !claimedByMe ? "disabled" : ""} aria-label="${claimedByMe ? "Release" : volunteer ? "Unavailable:" : "Claim"} chapter ${chapter}${volunteer && !claimedByMe ? `, claimed by ${volunteer}` : ""}">
              ${claimedByMe ? "Release" : volunteer ? "Reserved" : "Claim chapter"}
            </button>
          </li>`;
        }).join("")}
      </ul>
    </article>`).join("");
}

renderReservations();

const libraryStatus = document.getElementById("libraryStatus");
const libraryPause = document.getElementById("libraryPause");
const libraryStop = document.getElementById("libraryStop");

function speakText(text, statusElement, onStateChange = () => {}) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    statusElement.textContent = "Spoken playback is not available in this browser.";
    toast("Spoken playback is not available in this browser.", true);
    onStateChange(false);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  activeUtterance = utterance;
  utterance.onend = () => {
    if (activeUtterance !== utterance) return;
    activeUtterance = null;
    statusElement.textContent = "Playback finished.";
    onStateChange(false);
  };
  utterance.onerror = () => {
    if (activeUtterance !== utterance) return;
    activeUtterance = null;
    statusElement.textContent = "Playback could not be completed.";
    onStateChange(false);
    toast("Playback could not be completed. Please try again.", true);
  };
  statusElement.textContent = "Playing spoken sample.";
  onStateChange(true);
  window.speechSynthesis.speak(utterance);
}

function updateLibraryControls(playing) {
  libraryPause.disabled = !playing;
  libraryStop.disabled = !playing;
  libraryPause.textContent = window.speechSynthesis && window.speechSynthesis.paused ? "Resume" : "Pause";
}

libraryPause.addEventListener("click", () => {
  if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  else window.speechSynthesis.pause();
  libraryPause.textContent = window.speechSynthesis.paused ? "Resume" : "Pause";
});
libraryStop.addEventListener("click", () => {
  window.speechSynthesis.cancel();
  activeUtterance = null;
  libraryStatus.textContent = "Playback stopped.";
  updateLibraryControls(false);
});

function openRecording() {
  if (recordingDialog.open) return;
  recordingDialog.showModal();
}

document.getElementById("continueRecording").addEventListener("click", openRecording);

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function stopRecordingTimer() {
  window.clearInterval(recordingInterval);
  recordingInterval = null;
}

function updateRecordingUI() {
  const button = document.getElementById("recordToggle");
  const label = document.getElementById("recordControlLabel");
  const status = document.getElementById("recordingStatus");
  const levels = document.getElementById("audioLevels");
  const submit = document.getElementById("submitRecording");
  const playbackReview = document.getElementById("playbackReview");
  button.classList.toggle("is-recording", recordingStarted && !recordingPaused);
  button.setAttribute("aria-label", recordingStarted && !recordingPaused ? "Pause recording" : "Start recording");
  label.textContent = recordingStarted && !recordingPaused ? "Pause recording" : recordingPaused ? "Resume recording" : "Start recording";
  status.textContent = recordingStarted && !recordingPaused ? "Recording simulation in progress…" : recordingPaused ? "Simulation paused" : recordingSeconds > 0 ? "Simulation ready to submit" : "Ready when you are";
  levels.classList.toggle("recording", recordingStarted && !recordingPaused);
  playbackReview.classList.toggle("hidden", recordingSeconds === 0 || (recordingStarted && !recordingPaused));
  document.getElementById("recordingTimer").textContent = formatTime(recordingSeconds);
  submit.disabled = recordingSeconds === 0 || (recordingStarted && !recordingPaused);
}

document.getElementById("recordToggle").addEventListener("click", () => {
  if (recordingStarted && !recordingPaused) {
    recordingPaused = true;
    stopRecordingTimer();
  } else {
    recordingStarted = true;
    recordingPaused = false;
    recordingInterval = window.setInterval(() => {
      recordingSeconds += 1;
      updateRecordingUI();
    }, 1000);
  }
  updateRecordingUI();
});

document.getElementById("resetRecording").addEventListener("click", () => {
  stopRecordingTimer();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
  reviewIsPlaying = false;
  document.getElementById("playbackToggle").textContent = "▶  Play review";
  recordingSeconds = 0;
  recordingStarted = false;
  recordingPaused = false;
  updateRecordingUI();
  toast("Recording simulation reset. Start again whenever you’re ready.");
});

document.getElementById("playSample").addEventListener("click", () => {
  speakText("The robin who showed the way. Mary heard a soft rustle among the leaves, then a bright red robin appeared beside the garden path.", document.getElementById("recordingStatus"));
});
document.getElementById("playbackToggle").addEventListener("click", () => {
  const speech = window.speechSynthesis;
  if (reviewIsPlaying && speech.speaking) {
    speech.pause();
    reviewIsPlaying = false;
    document.getElementById("playbackStatus").textContent = "Playback paused.";
    document.getElementById("playbackToggle").textContent = "▶  Resume review";
    return;
  }
  if (speech && speech.paused && activeUtterance) {
    speech.resume();
    reviewIsPlaying = true;
    document.getElementById("playbackStatus").textContent = "Playing spoken sample.";
    document.getElementById("playbackToggle").textContent = "Ⅱ  Pause review";
    return;
  }
  speakText("Playback review of your simulated take. The robin who showed the way. Mary heard a soft rustle among the leaves, then a bright red robin appeared beside the garden path.", document.getElementById("playbackStatus"), (playing) => {
    reviewIsPlaying = playing;
    document.getElementById("playbackToggle").textContent = playing ? "Ⅱ  Pause review" : "▶  Play review";
  });
});
document.getElementById("closeDialog").addEventListener("click", () => recordingDialog.close());
recordingDialog.addEventListener("click", (event) => {
  if (event.target === recordingDialog) recordingDialog.close();
});
recordingDialog.addEventListener("close", () => {
  if (recordingStarted && !recordingPaused) {
    recordingPaused = true;
    stopRecordingTimer();
    updateRecordingUI();
  }
});

document.getElementById("submitRecording").addEventListener("click", () => {
  stopRecordingTimer();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
  reviewIsPlaying = false;
  recordingSeconds = 0;
  recordingStarted = false;
  recordingPaused = false;
  updateRecordingUI();
  recordingDialog.close();
  toast("Simulation submitted for review in this demo. Thank you for practicing!");
});

document.addEventListener("click", (event) => {
  const continueButton = event.target.closest("[data-continue]");
  if (continueButton) {
    openRecording();
    return;
  }
  const reviewButton = event.target.closest("[data-review]");
  if (reviewButton) {
    toast("This chapter is with our review team. We’ll let you know when it’s approved.");
    return;
  }
  const joinButton = event.target.closest("[data-join]");
  if (joinButton) {
    toast(`You joined “${joinButton.dataset.join}”. Your first chapter is ready.`);
    return;
  }
  const listenButton = event.target.closest("[data-listen]");
  if (listenButton) {
    const book = books.find((item) => item.title === listenButton.dataset.listen);
    if (book) speakText(`${book.title}, by ${book.author}. ${book.description}`, libraryStatus, updateLibraryControls);
    return;
  }
  const reservationButton = event.target.closest("[data-reserve]");
  if (reservationButton) {
    const [bookIndex, chapter] = reservationButton.dataset.reserve.split(":").map(Number);
    const book = reservationBooks[bookIndex];
    if (!book || chapter < 1 || chapter > book.chapters) return;
    const claimedBy = book.claimed[chapter];
    if (claimedBy && claimedBy !== "Alex Morgan") return;
    if (claimedBy === "Alex Morgan") {
      delete book.claimed[chapter];
      document.getElementById("reservationStatus").textContent = `Chapter ${chapter} of ${book.title} is available again.`;
    } else {
      book.claimed[chapter] = "Alex Morgan";
      document.getElementById("reservationStatus").textContent = `Chapter ${chapter} of ${book.title} is reserved for you.`;
    }
    renderReservations();
    document.querySelector(`[data-reserve="${bookIndex}:${chapter}"]`).focus();
  }
});

document.getElementById("playFeature").addEventListener("click", () => {
  speakText("Stories that feel like home. A hand-picked collection of gentle, familiar stories for a cozy afternoon.", libraryStatus, updateLibraryControls);
});
document.getElementById("menuToggle").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  const open = sidebar.classList.toggle("open");
  document.getElementById("menuToggle").setAttribute("aria-expanded", String(open));
  document.getElementById("menuToggle").setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});

const guideCopy = {
  "getting-started": { title: "Getting started", text: "Welcome to your recording journey. Choose a book that interests you, select an open chapter, and record in a quiet, comfortable space. You can listen back before submitting.", list: ["Use headphones to reduce background noise.", "Keep a glass of water nearby and take breaks.", "Your draft is safe while you record."] },
  "recording-tips": { title: "Recording tips", text: "A warm, natural reading voice is just right. There’s no need to perform—imagine you’re reading to a friend.", list: ["Speak clearly and at a comfortable pace.", "Leave a short pause between paragraphs.", "If you stumble, pause and start the sentence again."] },
  accessibility: { title: "Accessibility first", text: "OpenChapter is built with blind and low-vision listeners at the heart of every decision. Our community of listeners helps guide how books are recorded and reviewed.", list: ["Narrate punctuation naturally, without reading symbols aloud.", "Describe meaningful visual details when a project guide requests it.", "Every chapter is reviewed for clarity and listening comfort."] },
};

document.querySelectorAll("[data-open-guide]").forEach((button) => button.addEventListener("click", () => {
  const guide = guideCopy[button.dataset.openGuide];
  document.getElementById("infoDialogContent").innerHTML = `<h2 id="infoDialogTitle">${guide.title}</h2><p>${guide.text}</p><ul>${guide.list.map((item) => `<li>${item}</li>`).join("")}</ul>`;
  infoDialog.showModal();
}));
document.getElementById("closeInfoDialog").addEventListener("click", () => infoDialog.close());
infoDialog.addEventListener("click", (event) => {
  if (event.target === infoDialog) infoDialog.close();
});
document.getElementById("contactTeam").addEventListener("click", () => toast("Thanks for reaching out! Our volunteer care team will be in touch."));

const recordings = [
  { cover: "cover-green", symbol: "✿", title: "The Secret Garden", detail: "Chapter 4 · Frances Hodgson Burnett", status: "In progress", statusClass: "status-progress", updated: "Oct 20, 2024", action: "Continue →", next: true },
  { cover: "cover-peach", symbol: "☼", title: "Anne of Green Gables", detail: "Chapter 2 · L. M. Montgomery", status: "In review", statusClass: "status-review", updated: "Oct 18, 2024", action: "View details →" },
  { cover: "cover-blue", symbol: "✧", title: "Poems of the Open Road", detail: "Chapter 6 · Various authors", status: "Approved", statusClass: "status-approved", updated: "Oct 16, 2024", action: "View details →" },
];
document.getElementById("recordingTableRows").innerHTML = recordings.map((item) => `
  <tr>
    <td><span class="table-book-cover ${item.cover}" aria-hidden="true">${item.symbol}</span><span class="table-title"><strong>${item.title}</strong><small>${item.detail}</small></span></td>
    <td><span class="status-pill ${item.statusClass}"><i></i> ${item.status}</span></td><td>${item.updated}</td>
    <td><button class="row-action" ${item.next ? "data-continue" : "data-review"}>${item.action}</button></td>
  </tr>`).join("");
document.getElementById("mobileRecordingList").innerHTML = recordings.map((item) => `
  <article class="mobile-recording-card"><span class="table-book-cover ${item.cover}" aria-hidden="true">${item.symbol}</span><span class="table-title"><strong>${item.title}</strong><small>${item.detail}</small><small>${item.status}</small></span><button class="row-action" ${item.next ? "data-continue" : "data-review"}>${item.action}</button></article>`).join("");

updateRecordingUI();
