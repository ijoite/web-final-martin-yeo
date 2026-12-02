/* 페이지: 박스오피스(boxoffice.html)   만든 사람: 박희성(ijoite)
   맡은 기능: 필수 6 KOBIS 박스오피스 + TMDB 영화 포스터 매칭
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: README.md의 생성형 AI 사용 내역 참고 */

// boxoffice.js : KOBIS 어제 박스오피스 불러오기(board.js의 기본형과 같은 짜임)
async function loadBoxOffice() {
  const list = document.getElementById("boxoffice");
  setState(list, "loading", "어제 박스오피스를 불러오는 중입니다.");
  try {
    const data = await fetchJSON(kobisUrl("boxoffice/searchDailyBoxOfficeList", { targetDt: yesterday() }));
    setState(list, "done", "");
    renderBoxOffice(data.boxOfficeResult.dailyBoxOfficeList);   // KOBIS 응답 경로
  } catch (err) {
    setState(list, "error", "박스오피스를 불러오지 못했습니다(" + err.message + ")");
  }
}
loadBoxOffice();

// renderBoxOffice : KOBIS 박스오피스 배열 ⇒ 순위 목록을 그림(반환값 없음)
// KOBIS는 숫자도 글자로 줍니다("152340"). 계산하거나 쉼표를 넣을 때는 Number()로 바꿉니다.
function renderBoxOffice(movies) {
  const list = document.getElementById("boxoffice");
  let html = "";
  for (const m of movies) {
    html += `
      <li class="bo-item">
        <span class="bo-rank">${escapeHTML(m.rank)}</span>
        <div class="bo-poster"><div class="poster-fallback">${escapeHTML(m.movieNm[0])}</div></div>
        <div class="bo-info">
          <h2>${escapeHTML(m.movieNm)}</h2>
          <p>개봉 ${escapeHTML(m.openDt.trim() || "정보 없음")}</p>
          <p>누적 관객 ${formatNumber(m.audiAcc)}명(어제 ${formatNumber(m.audiCnt)}명)</p>
          <p class="bo-change">순위 변동 ${changeText(m)}</p>
        </div>
      </li>`;
  }
  list.innerHTML = html;
  if (movies.length === 0) {
    setState(list, "empty", "어제 박스오피스 자료가 없습니다.");
    return;
  }
  matchPosters(movies);
}

// formatNumber : 숫자(글자도 됨) ⇒ 천 단위 쉼표 글자(#2, #3과 같음)
function formatNumber(n) {
  return Number(n).toLocaleString("ko-KR");
}

// changeText : 박스오피스 영화 한 편 ⇒ 순위 변동 글자(새로 들어옴 NEW, 올라감 ▲, 내려감 ▼, 그대로 -)
function changeText(m) {
  if (m.rankOldAndNew === "NEW") {
    return "NEW";
  }
  const n = Number(m.rankInten);     // 어제보다 몇 계단 올랐나("2" 올라감, "-1" 내려감, "0" 그대로)
  if (n > 0) {
    return "▲ " + n;
  }
  if (n < 0) {
    return "▼ " + (-n);
  }
  return "-";
}

// findPoster : KOBIS 영화 한 편 ⇒ TMDB에서 개봉 연도가 같은 첫 결과의 poster_path(없거나 오류면 null)
async function findPoster(m) {
  try {
    const data = await fetchJSON(tmdbUrl("search/movie", { query: m.movieNm }));
    const year = m.openDt.trim().slice(0, 4);
    for (const r of data.results) {
      const tmdbYear = (r.release_date || "").slice(0, 4);
      if (r.poster_path && (year === "" || tmdbYear === year)) {
        return r.poster_path;
      }
    }
    return null;
  } catch (err) {
    return null;
  }
}

// matchPosters : 박스오피스 배열 ⇒ 위에서부터 한 편씩 TMDB 포스터를 찾아 .bo-poster에 넣기
async function matchPosters(movies) {
  const posters = document.querySelectorAll("#boxoffice .bo-poster");
  let index = 0;
  for (const m of movies) {
    const path = await findPoster(m);
    if (path !== null && posters[index]) {
      posters[index].innerHTML = `<img class="poster" src="${posterUrl(path, "w342")}" alt="${escapeHTML(m.movieNm)} 포스터">`;
    }
    index = index + 1;
  }
}