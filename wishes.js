/* Shadow wish tree. Fill in the two values from Supabase. */
const SUPABASE_URL = "https://fycjgvncdntgxznaisot.supabase.co";
const SUPABASE_KEY = "sb_publishable_FFhZXmc-6YSxYRqgLOod5Q_53BTw6gA"; // never the secret / service_role key

(async () => {
  const CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0";
  const THREE = await import(CDN + "/+esm");
  const { GLTFLoader } = await import(CDN + "/examples/jsm/loaders/GLTFLoader.js/+esm");

  document.head.insertAdjacentHTML("beforeend", `<style>
    .wishes{width:100%;max-width:680px}
    .wishes canvas{width:100%;height:460px;touch-action:pan-y;cursor:grab}
    .wishes button,.wish-box button{height:42px;padding:0 20px;border:0;border-radius:50px;background:#fff;color:#000;font:600 12px Inter,sans-serif;cursor:pointer}
    .wish-note{min-height:44px;margin:8px 0;color:#aaa;font-size:13px;line-height:1.6;overflow-wrap:anywhere}
    .wish-note:has(b){width:100%;padding:16px 20px;margin:10px 0;border:1px solid #444;border-radius:16px;background:#111;color:#fff;font-size:18px;text-align:left}
    .wish-note b{display:block;margin-bottom:4px;font-size:14px;color:#ffb938}
    .wish-box{margin:auto;width:min(92vw,380px);padding:22px;border:1px solid #333;border-radius:18px;background:#0c0c0c;color:#fff}
    .wish-box input,.wish-box textarea{width:100%;margin-bottom:10px;padding:12px;border:1px solid #333;border-radius:10px;background:#050505;color:#fff;font:14px Inter,sans-serif}
    @media(min-width:1000px){
      .stage{padding-right:calc(380px + 10vw)}
      .wishes{position:fixed;right:10vw;top:calc(var(--nav-h) + 56px);bottom:62px;width:360px;display:flex;flex-direction:column;align-items:center}
      .wishes canvas{flex:1;min-height:0;height:0}
    }
  </style>`);

  const section = document.createElement("section");
  section.className = "wishes";
  section.innerHTML = `<canvas aria-label="Wish tree"></canvas>
    <p class="wish-note" aria-live="polite">Drag to spin the tree. Tap an ornament to read a wish.</p>
    <button type="button">Make a wish</button>
    <p style="margin-top:8px;font-size:10px;color:#666">Tree model: <a style="color:inherit" href="https://sketchfab.com/3d-models/xmas-tree-97a40736d2e149e5b0af1e856abb00d3" target="_blank" rel="noopener">XMas Tree by anybody</a>, <a style="color:inherit" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, compressed</p>`;
  document.querySelector(".stage").appendChild(section);

  const box = document.createElement("dialog");
  box.className = "wish-box";
  box.innerHTML = `<form>
    <input name="name" placeholder="Your name" maxlength="24" required>
    <textarea name="wish" placeholder="What do you want in the executor?" maxlength="200" rows="3" required></textarea>
    <button>Hang my wish</button> <button type="button" data-close>Cancel</button>
  </form>`;
  document.body.appendChild(box);

  const note = section.querySelector(".wish-note");
  const canvas = section.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 3, 11);
  camera.lookAt(0, 2.5, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223322, 2.2));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.5);
  sun.position.set(3, 6, 5);
  const spin = new THREE.Group();
  const ornaments = new THREE.Group();
  spin.add(ornaments);
  scene.add(sun, spin);

  let tree;
  const errors = [];
  // tree-data.js holds the model, so it also works when opened from your PC
  if (window.TREE_GLB) {
    try {
      const bytes = Uint8Array.from(atob(window.TREE_GLB), c => c.charCodeAt(0));
      tree = (await new GLTFLoader().parseAsync(bytes.buffer, "")).scene;
    } catch (err) {
      errors.push("tree-data.js: " + err.message);
    }
  }
  for (const file of tree ? [] : ["tree.glb", "xmas_tree.glb"]) {
    try {
      tree = (await new GLTFLoader().loadAsync(file)).scene;
      break;
    } catch (err) {
      console.warn("Could not load " + file, err);
      errors.push(file + ": " + err.message);
    }
  }
  if (!tree) {
    note.textContent = "v4, tree did not load. " + errors.join(" | ");
    tree = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 24),
      new THREE.MeshStandardMaterial({ color: 0x1f6b42 }));
  }
  // scale any model to 5 units tall, standing on the floor, centred
  const size = new THREE.Box3().setFromObject(tree).getSize(new THREE.Vector3());
  tree.scale.multiplyScalar(5 / size.y);
  const bounds = new THREE.Box3().setFromObject(tree);
  const mid = bounds.getCenter(new THREE.Vector3());
  tree.position.x -= mid.x;
  tree.position.z -= mid.z;
  tree.position.y -= bounds.min.y;
  spin.add(tree);

  const ray = new THREE.Raycaster();
  const colors = [0xe8483f, 0xffb938, 0x3f7fe0, 0xffe6b0];

  // same wish id always lands in the same spot
  function spot(id) {
    const angle = id * 2.39996;
    const y = 1 + ((id * 0.618) % 1) * 3.3;
    const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    spin.rotation.y = 0;
    spin.updateMatrixWorld(true);
    ray.set(dir.clone().multiplyScalar(10).setY(y), dir.clone().negate());
    const hit = ray.intersectObject(tree, true)[0];
    const radius = hit ? Math.hypot(hit.point.x, hit.point.z) : 1.8 * (1 - y / 5);
    return dir.multiplyScalar(radius + 0.1).setY(y);
  }

  function nameTag(name) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 48;
    const g = c.getContext("2d");
    g.font = "600 26px Inter, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 6;
    g.strokeText(name, 128, 32, 248);
    g.fillStyle = "#fff";
    g.fillText(name, 128, 32, 248);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
    tag.scale.set(1.1, 0.2, 1);
    tag.position.y = -0.24;
    return tag;
  }

  const api = SUPABASE_URL + "/rest/v1/wishes";
  const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };

  async function load() {
    const res = await fetch(api + "?select=id,name,wish&order=id.desc&limit=150", { headers });
    if (!res.ok) return;
    const angle = spin.rotation.y;
    const rows = await res.json();
    for (const old of [...ornaments.children])
      if (!rows.some(r => r.id === old.userData.id)) ornaments.remove(old); // you deleted it
    for (const row of rows) {
      if (ornaments.children.some(o => o.userData.id === row.id)) continue;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16),
        new THREE.MeshStandardMaterial({ color: colors[row.id % 4], metalness: 0.5, roughness: 0.25 }));
      ball.position.copy(spot(row.id));
      ball.userData = row;
      ball.add(nameTag(row.name));
      ornaments.add(ball);
    }
    spin.rotation.y = angle;
  }

  let dragX = null, moved = 0;
  canvas.onpointerdown = e => { dragX = e.clientX; moved = 0; };
  addEventListener("pointerup", () => dragX = null);
  addEventListener("pointercancel", () => dragX = null);
  canvas.onpointermove = e => {
    if (dragX === null) return;
    spin.rotation.y += (e.clientX - dragX) * 0.01;
    moved += Math.abs(e.clientX - dragX);
    dragX = e.clientX;
  };
  canvas.onclick = e => {
    if (moved > 5) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1,
      -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = ray.intersectObjects(ornaments.children, false)[0];
    del.hidden = true;
    if (!hit) return;
    const { id, name, wish } = hit.object.userData;
    const who = document.createElement("b");
    who.textContent = `${name} wishes`;
    note.replaceChildren(who, wish);
    del.dataset.id = id;
    del.hidden = !mine.includes(id);
    if (location.hash === "#admin") remove(id, name, wish);
  };

  // open your site with #admin at the end, then tap an ornament
  async function remove(id, name, wish) {
    const pass = prompt(`Delete this wish from ${name}?\n"${wish}"\nType your admin password:`);
    if (!pass) return;
    const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/delete_wish", {
      method: "POST", headers, body: JSON.stringify({ wish_id: id, pass }) });
    const deleted = res.ok && await res.json();
    note.textContent = deleted ? "Wish deleted." : "Not deleted. Check your password.";
    if (deleted) await load();
  }

  // this browser remembers a private code and which wishes are its own
  function saved(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  const token = saved("shadow-token", null) ?? crypto.randomUUID();
  save("shadow-token", token);
  let mine = saved("shadow-wishes", []);

  const del = document.createElement("button");
  del.type = "button";
  del.textContent = "Delete my wish";
  del.hidden = true;
  del.style.marginBottom = "8px";
  note.after(del);
  del.onclick = async () => {
    const id = Number(del.dataset.id);
    const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/delete_my_wish", {
      method: "POST", headers, body: JSON.stringify({ wish_id: id, token }) });
    const deleted = res.ok && await res.json();
    note.textContent = deleted ? "Your wish was deleted." : "That didn't delete. Try again.";
    del.hidden = true;
    if (deleted) await load();
  };

  section.querySelector("button:not([hidden])").onclick = () => box.showModal();
  box.querySelector("[data-close]").onclick = () => box.close();
  box.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    const send = form.querySelector("button");
    send.disabled = true;
    try {
      const res = await fetch(api + "?select=id", { method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({ name: form.elements.name.value.trim(), wish: form.elements.wish.value.trim(), owner: token }) });
      if (!res.ok) throw new Error();
      mine.push((await res.json())[0].id);
      save("shadow-wishes", mine);
      form.reset();
      note.textContent = "Your wish is on the tree.";
      await load();
    } catch (_) {
      note.textContent = "That didn't send. Wait a minute and try again.";
    }
    box.close();
    send.disabled = false;
  };

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setAnimationLoop(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (dragX === null && !still && !box.open) spin.rotation.y += 0.0015;
    renderer.render(scene, camera);
  });

  load();
  setInterval(load, 30000);
})();
