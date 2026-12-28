// Hexágonos 3D da abertura, tirados do símbolo da Cisco
(() => {
  const canvas = document.getElementById('hex');
  if (!window.THREE || !canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.z = 16;

  // ambiente de reflexo: um estúdio simples com painéis de luz
  const estudio = new THREE.Scene();
  estudio.background = new THREE.Color(0x11144a);
  const painel = (cor, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m);
  };
  painel(0xffffff, 8, 3, -4, 7, 4);
  painel(0x6f8cff, 3, 9, 8, 0, 2);
  painel(0x3a43d6, 10, 4, 0, -8, 3);
  painel(0xffffff, 1.2, 8, -9, 1, -2);
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(estudio, 0.02).texture;

  cena.add(new THREE.HemisphereLight(0x9fb0ff, 0x0c0e36, 0.45));
  const sol = new THREE.DirectionalLight(0xffffff, 0.9); sol.position.set(-4, 6, 8); cena.add(sol);
  const contra = new THREE.PointLight(0x5f7bff, 1.4, 40); contra.position.set(7, -2, 4); cena.add(contra);

  // hexágono de cantos arredondados, com bisel
  const forma = new THREE.Shape();
  const v = [...Array(6)].map((_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return new THREE.Vector2(Math.cos(a), Math.sin(a)); });
  v.forEach((p, i) => {
    const de = p.clone().lerp(v[(i + 5) % 6], 0.16), para = p.clone().lerp(v[(i + 1) % 6], 0.16);
    if (i === 0) forma.moveTo(de.x, de.y); else forma.lineTo(de.x, de.y);
    forma.quadraticCurveTo(p.x, p.y, para.x, para.y);
  });
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 8, curveSegments: 16 });
  geo.center();

  const mat = cor => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cor).convertSRGBToLinear(), metalness: 0.35, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.25 });
  const azul = mat(0x2f37c4), royal = mat(0x222782), vermelho = mat(0xd8343a), branco = mat(0xe9ebff);

  // x, y (fração da tela), z, tamanho, material, rotação
  const dados = [
    [0.50, 0.38, 0, 2.5, azul, [0.25, -0.5, 0.2]],
    [0.82, 0.02, -2, 2.9, royal, [-0.3, -0.7, 0.5]],
    [0.12, 0.62, -3, 1.7, royal, [0.6, 0.4, 0.1]],
    [0.20, 0.20, 1.5, 0.85, vermelho, [0.3, 0.6, -0.4]],
    [0.90, 0.68, 0.5, 1.05, azul, [-0.5, 0.3, 0.3]],
    [-0.62, 0.78, -4, 1.3, azul, [0.4, -0.4, 0.6]],
    [0.93, -0.3, -1, 0.75, branco, [0.7, 0.2, 0]]
  ];
  const grupo = new THREE.Group(); cena.add(grupo);
  const pecas = dados.map(([x, y, z, s, m, r], i) => {
    const p = new THREE.Mesh(geo, m); p.rotation.set(...r); grupo.add(p);
    return { p, x, y, z, s, r, i };
  });

  let w = 0, h = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const medir = () => {
    const c = canvas.getBoundingClientRect();
    renderer.setSize(c.width, c.height, false);
    camera.aspect = c.width / c.height; camera.updateProjectionMatrix();
    h = Math.tan(THREE.MathUtils.degToRad(16)) * camera.position.z; w = h * camera.aspect;
  };
  addEventListener('resize', () => { medir(); if (calmo) desenha(0); });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  const t0 = performance.now();
  const desenha = agora => {
    const t = calmo ? 3 : (agora - t0) / 1000;
    const rola = Math.min(1, scrollY / innerHeight);
    const estreito = camera.aspect < 0.85;
    sx += (mx - sx) * 0.04; sy += (my - sy) * 0.04;
    const entra = calmo ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.2), 4);
    pecas.forEach(({ p, x, y, z, s, r, i }) => {
      const esc = s * (estreito ? 0.56 : Math.min(1, camera.aspect / 1.6));
      const px = estreito ? x * 0.95 : x, py = estreito ? y * 0.5 + 0.34 : y;
      p.position.set(px * w + sx * (z + 5) * 0.22, py * h + Math.sin(t * 0.55 + i * 1.7) * 0.18 - (1 - entra) * (6 + i) + rola * (2 + i * 0.7), z);
      p.scale.setScalar(esc);
      p.rotation.set(r[0] + Math.sin(t * 0.3 + i) * 0.22 + rola * 1.2 + sy * 0.4, r[1] + t * 0.09 * (i % 2 ? 1 : -1) + Math.sin(t * 0.2 + i) * 0.2 + sx * 0.5, r[2] + rola * 0.8);
    });
    renderer.render(cena, camera);
  };

  medir();
  if (calmo) { desenha(0); return; }
  let visivel = true;
  const laco = a => { desenha(a); if (visivel) requestAnimationFrame(laco); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visivel) { visivel = true; requestAnimationFrame(laco); }
    else if (!e.isIntersecting) visivel = false;
  }).observe(canvas);
  requestAnimationFrame(laco);
})();
