// The page around the 3D view: the scene list. Everything comes from data/now/site.json, which make.py writes.
// The page with times, steps, accuracy and the comparison with Cosmos 3 is in the git history (until commit 2554c98f); site.json still has its numbers.
const $ = (id) => document.getElementById(id);
export const startCamera = (s) => Math.max(0, (s.photos || []).findIndex((p) => p.name === (s.compare?.cosmos?.films?.[0]?.cam || s.compare?.cosmos?.cam || Object.keys(s.pictures?.films || {})[0] || s.pictures?.cam)));  // the 3D view starts here

let viewer;
async function start() {
  const site = await (await fetch("data/now/site.json")).json(), list = site.scenes.filter((s) => s.made && !s.older && s.menu), box = $("scene");
  const pick = async (id, first) => {
    const s = list.find((x) => x.id === id) || list.find((x) => x.id === site.first) || list[0], p = s.photos?.[startCamera(s)]; box.value = s.id; history.replaceState(null, "", "?scene=" + s.id);
    $("busy").style.backgroundImage = p ? `url(${s.folder}/${p.file})` : ""; $("busy").style.display = "grid"; $("busy").firstElementChild.textContent = "Loading…"; viewer ??= import("./app.js"); await (await viewer).open(s, first);
  };
  box.replaceChildren(...list.map((s) => new Option(s.title, s.id))); box.onchange = () => pick(box.value).catch(fail); await pick(new URLSearchParams(location.search).get("scene"), true);
}
function fail(e) { $("busy").firstElementChild.textContent = "Could not load: " + e.message; console.error(e); }
start().catch(fail);
