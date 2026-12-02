/* 페이지: 보드(index.html)   만든 사람: 박희성(ijoite)
   맡은 기능: 필수 1 실시간 목록, 2 요청을 바꾸는 검색, 3 정렬 2가지 이상, 5 찜과 찜 모두 지우기
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: README.md의 생성형 AI 사용 내역 참고 */

// 현재 화면에 표시할 영화 배열과 저장된 찜(id) 배열
let movies = [];
const liked = loadLiked();

// sortBy : 배열, 키 이름, 참이면 내림차순 ⇒ 정렬한 새 배열
const sortBy = (list, key, desc) => {
  const sign = desc ? -1 : 1;
  return [...list].sort((a, b) => {
    if (typeof a[key] === "string") {
      return a[key].localeCompare(b[key]) * sign;
    }
    return (a[key] - b[key]) * sign;
  });
};

// getView : 현재 정렬 상자 기준으로 정렬한 새 배열 반환
function getView() {
  const key = document.getElementById("sort").value;
  return sortBy(movies, key, key !== "title");
}

function refresh() {
  renderCards(getView());
}

// renderCards : 영화 배열 ⇒ 보드에 카드 생성(반환값 없음)
function renderCards(list) {
  const board = document.getElementById("board");
  board.innerHTML = "";

  for (const m of list) {
    const card = document.createElement("article");
    card.className = "card";
    card.setAttribute("data-id", m.id);
    if (m.rating >= 8) {
      card.classList.add("hot");
    }

    // 포스터가 없으면 대체 표지(제목 첫 글자)
    let posterHtml = `<div class="poster-fallback">${escapeHTML(m.title[0])}</div>`;
    if (m.poster !== null) {
      posterHtml = `<img class="poster" src="${posterUrl(m.poster, "w342")}" alt="${escapeHTML(m.title)} 포스터">`;
    } else {
      card.classList.add("no-poster");
    }

    // 평가가 하나도 없는 영화(평점 0)는 숫자 대신 "평점 없음"
    let rating = "평점 없음";
    if (m.rating > 0) {
      rating = m.rating.toFixed(1);
    }

    // 찜한 영화면 liked 클래스 추가
    let likeClass = "like";
    if (liked.includes(m.id)) {
      likeClass = "like liked";
    }

    card.innerHTML = `
      ${posterHtml}
      <span class="badge">${rating}</span>
      <div class="info">
        <h2>${escapeHTML(m.title)}</h2>
        <p class="year">${escapeHTML(m.date || "개봉일 미정")}</p>
        <button class="${likeClass}" type="button">♥</button>
      </div>`;
    board.appendChild(card);
  }

  document.getElementById("count").textContent = list.length + "편";
  document.getElementById("likeCount").textContent = liked.length;

  // 0건이면 빈 결과 문구 표시
  if (list.length === 0) {
    setState(board, "empty", "조건에 맞는 영화가 없습니다.");
  } else {
    setState(board, "done", "");
  }
}

// board.js : 상영 중 목록 불러오기(필수 1)
async function loadNowPlaying() {
  const board = document.getElementById("board");
  setState(board, "loading", "영화 목록을 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl("movie/now_playing", { region: "KR" }));
    movies = data.results.map(toMovie);
    refresh();
  } catch (err) {
    setState(board, "error", "목록을 불러오지 못했습니다(" + err.message + ")");
  }
}

// 검색어로 TMDB search/movie 다시 불러오기(필수 2)
async function loadSearch(keyword) {
  const board = document.getElementById("board");
  setState(board, "loading", "검색 결과를 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl("search/movie", { query: keyword }));
    movies = data.results.map(toMovie);
    refresh();
  } catch (err) {
    setState(board, "error", "검색 결과를 불러오지 못했습니다(" + err.message + ")");
  }
}

// 검색창 Enter 이벤트: 비어 있으면 상영 중 목록, 있으면 검색 API 호출
document.getElementById("q").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const keyword = e.target.value.trim();
    if (keyword === "") {
      loadNowPlaying();
    } else {
      loadSearch(keyword);
    }
  }
});

// 정렬 변경 이벤트(필수 3)
document.getElementById("sort").addEventListener("change", refresh);

// 보드 클릭 위임: ♥ 누르면 찜 토글, 카드 나머지 누르면 상세 페이지로 이동(필수 5)
document.getElementById("board").addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const id = Number(card.getAttribute("data-id"));

  if (e.target.closest(".like")) {
    const i = liked.indexOf(id);
    if (i === -1) {
      liked.push(id);
    } else {
      liked.splice(i, 1);
    }
    saveLiked(liked);
    refresh();
    return;
  }

  location.href = "detail.html?id=" + id;
});

// 찜 모두 지우기 버튼(필수 5)
document.getElementById("clearLiked").addEventListener("click", () => {
  liked.splice(0, liked.length);
  saveLiked(liked);
  refresh();
});

loadNowPlaying();