import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const DEPTH = 6.4;

const LIFT = {
  subgrade: 0,
  selected: 0.15,
  subbase: 0.32,
  base: 0.5,
  cushion: 0.5,
  prime: 0.7,
  binder: 0.86,
  tack: 1.02,
  wearing: 1.16,
  slab: 1.12,
  joint: 1.2,
  shoulder: 0.62,
  slope: 0.22,
  ditch: 0.05,
  crossfall: 1.28,
};

export function mountRoad(canvas, onSelect) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xd5e6f0, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  const home = new THREE.Vector3(8.4, 4.4, 8.6);
  camera.position.copy(home);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.4, 1.15, 0);
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 4.5;
  controls.maxDistance = 22;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  controls.autoRotate = !motion.matches;
  controls.autoRotateSpeed = 0.55;
  canvas.addEventListener("pointerdown", () => {
    controls.autoRotate = false;
  });

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6d7c62, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.45);
  sun.position.set(7, 12, 6);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xc9d7ee, 0.4);
  fill.position.set(-8, 3, -5);
  scene.add(fill);

  const root = new THREE.Group();
  scene.add(root);

  const state = {
    mode: "flex",
    showBinder: true,
    showSelected: true,
    exploded: 0,
    selected: "wearing",
  };

  /** @type {Map<string, THREE.Mesh[]>} */
  const meshes = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function material(hex, roughness = 0.88, metalness = 0.02) {
    return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
  }

  function addMesh(geo, mat, id) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id = id;
    root.add(mesh);
    if (!meshes.has(id)) meshes.set(id, []);
    meshes.get(id).push(mesh);
    return mesh;
  }

  function band(x0, x1, y0, thick, slope) {
    const yb = (x) => y0 - Math.abs(x) * slope;
    const shape = new THREE.Shape();
    shape.moveTo(x0, yb(x0));
    if (x0 < 0 && x1 > 0) shape.lineTo(0, yb(0));
    shape.lineTo(x1, yb(x1));
    shape.lineTo(x1, yb(x1) + thick);
    if (x0 < 0 && x1 > 0) shape.lineTo(0, yb(0) + thick);
    shape.lineTo(x0, yb(x0) + thick);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false });
    geo.translate(0, 0, -DEPTH / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function sideShoulder(sign, xInner, xOuter, yBottom, yTopAtInner, slope) {
    const yTop = (x) => yTopAtInner - (Math.abs(x) - Math.abs(xInner)) * slope;
    const yBot = (x) => yBottom - (Math.abs(x) - Math.abs(xInner)) * slope * 0.35;
    const shape = new THREE.Shape();
    const a = sign < 0 ? xOuter : xInner;
    const b = sign < 0 ? xInner : xOuter;
    shape.moveTo(a, yBot(a));
    shape.lineTo(b, yBot(b));
    shape.lineTo(b, yTop(b));
    shape.lineTo(a, yTop(a));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false });
    geo.translate(0, 0, -DEPTH / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function slopeWedge(sign, xInner, xOuter, yHigh, yLow) {
    const shape = new THREE.Shape();
    if (sign > 0) {
      shape.moveTo(xInner, yLow);
      shape.lineTo(xOuter, yLow);
      shape.lineTo(xInner, yHigh);
    } else {
      shape.moveTo(xInner, yLow);
      shape.lineTo(xOuter, yLow);
      shape.lineTo(xInner, yHigh);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false });
    geo.translate(0, 0, -DEPTH / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function rebuild() {
    for (const child of [...root.children]) {
      root.remove(child);
      child.geometry?.dispose?.();
      const mats = [].concat(child.material || []);
      mats.forEach((item) => item.dispose?.());
    }
    meshes.clear();

    const flex = state.mode === "flex";
    const half = 3.45;
    const shoulderW = 1.45;
    const slopeRun = 2.15;
    const fall = 0.055;
    const tSub = 0.78;
    const tSel = state.showSelected ? 0.24 : 0;
    const tSubbase = 0.28;
    const tBase = 0.34;
    const tPrime = 0.04;
    const tBinder = state.showBinder ? 0.15 : 0;
    const tTack = state.showBinder ? 0.028 : 0;
    const tWear = 0.1;
    const tCushion = 0.16;
    const tSlab = 0.3;

    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.18, 14),
      material(0xd5e3cf, 1, 0)
    );
    ground.position.y = -0.09;
    ground.userData.ignore = true;
    root.add(ground);

    let y = 0;
    addMesh(band(-9.2, 9.2, y, tSub, 0.012), material(0x8a6244, 0.96), "subgrade");
    y += tSub;
    if (state.showSelected) {
      addMesh(
        band(-(half + shoulderW + 0.15), half + shoulderW + 0.15, y, tSel, fall * 0.25),
        material(0xc6a36a, 0.94),
        "selected"
      );
      y += tSel;
    }
    const ySubbase = y;
    addMesh(
      band(-(half + shoulderW), half + shoulderW, y, tSubbase, fall * 0.45),
      material(0xb8895a, 0.92),
      "subbase"
    );
    y += tSubbase;

    let surfaceTop = y;
    if (flex) {
      addMesh(
        band(-(half + shoulderW * 0.15), half + shoulderW * 0.15, y, tBase, fall * 0.7),
        material(0xd7c4a3, 0.9),
        "base"
      );
      y += tBase;
      const yBaseTop = y;
      addMesh(band(-half, half, y, tPrime, fall), material(0x1a1a1a, 0.45, 0.08), "prime");
      y += tPrime;
      if (state.showBinder) {
        addMesh(band(-half, half, y, tBinder, fall), material(0x3a332c, 0.8), "binder");
        y += tBinder;
        addMesh(band(-half, half, y, tTack, fall), material(0x141414, 0.4, 0.06), "tack");
        y += tTack;
      }
      addMesh(band(-half, half, y, tWear, fall), material(0x2b2e33, 0.7, 0.04), "wearing");
      surfaceTop = y + tWear;
      const edgeTop = surfaceTop - half * fall;
      addMesh(
        sideShoulder(1, half, half + shoulderW, yBaseTop - half * fall * 0.7, edgeTop, fall),
        material(0xa89070, 0.92),
        "shoulder"
      );
      addMesh(
        sideShoulder(-1, -half, -(half + shoulderW), yBaseTop - half * fall * 0.7, edgeTop, fall),
        material(0xa89070, 0.92),
        "shoulder"
      );

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.015, DEPTH * 0.78),
        material(0xf7f3ea, 0.45)
      );
      stripe.position.set(0, surfaceTop + 0.012, 0);
      stripe.userData.ignore = true;
      root.add(stripe);

      const arrowMat = material(0xf5b400, 0.35, 0.08);
      const arrow = addMesh(new THREE.BoxGeometry(1.5, 0.07, 0.28), arrowMat, "crossfall");
      arrow.position.set(1.15, surfaceTop + 0.08, 1.15);
      const head = addMesh(new THREE.ConeGeometry(0.2, 0.42, 10), arrowMat.clone(), "crossfall");
      head.rotation.z = -Math.PI / 2;
      head.position.set(2.05, surfaceTop + 0.08, 1.15);
    } else {
      addMesh(
        band(-(half + 0.05), half + 0.05, y, tCushion, fall * 0.55),
        material(0xe6d7b8, 0.9),
        "cushion"
      );
      y += tCushion;
      addMesh(band(-half, half, y, tSlab, fall), material(0xd9dde2, 0.48, 0.04), "slab");
      surfaceTop = y + tSlab;
      const edgeTop = surfaceTop - half * fall;
      addMesh(
        sideShoulder(1, half, half + shoulderW, ySubbase + tSubbase, edgeTop, fall * 0.8),
        material(0xa89070, 0.92),
        "shoulder"
      );
      addMesh(
        sideShoulder(-1, -half, -(half + shoulderW), ySubbase + tSubbase, edgeTop, fall * 0.8),
        material(0xa89070, 0.92),
        "shoulder"
      );
      const joint = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.07, DEPTH * 0.98),
        material(0x5c656e, 0.55)
      );
      joint.position.set(0, surfaceTop - 0.03, 0);
      joint.userData.id = "joint";
      root.add(joint);
      meshes.set("joint", [joint]);

      const arrowMat = material(0xf5b400, 0.35, 0.08);
      const arrow = addMesh(new THREE.BoxGeometry(1.5, 0.07, 0.28), arrowMat, "crossfall");
      arrow.position.set(1.15, surfaceTop + 0.08, 1.15);
      const head = addMesh(new THREE.ConeGeometry(0.2, 0.42, 10), arrowMat.clone(), "crossfall");
      head.rotation.z = -Math.PI / 2;
      head.position.set(2.05, surfaceTop + 0.08, 1.15);
    }

    const outer = half + shoulderW;
    const yHigh = surfaceTop - outer * fall * 0.85;
    const yLow = 0.42;
    addMesh(slopeWedge(1, outer, outer + slopeRun, yHigh, yLow), material(0x6b8f71, 0.95), "slope");
    addMesh(
      slopeWedge(-1, -outer, -(outer + slopeRun), yHigh, yLow),
      material(0x6b8f71, 0.95),
      "slope"
    );

    const ditchMat = new THREE.MeshStandardMaterial({
      color: 0x6f9db8,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
    });
    addMesh(new THREE.BoxGeometry(1.15, 0.28, DEPTH), ditchMat, "ditch");
    meshes.get("ditch")[0].position.set(outer + slopeRun + 0.7, 0.2, 0);
    const ditchLeft = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, DEPTH), ditchMat.clone());
    ditchLeft.position.set(-(outer + slopeRun + 0.7), 0.2, 0);
    ditchLeft.userData.id = "ditch";
    root.add(ditchLeft);
    meshes.get("ditch").push(ditchLeft);

    applyExplode();
    highlight(state.selected);
  }

  function applyExplode() {
    meshes.forEach((list, id) => {
      const lift = (LIFT[id] || 0) * state.exploded;
      list.forEach((mesh) => {
        if (mesh.userData.baseY == null) mesh.userData.baseY = mesh.position.y;
        mesh.position.y = mesh.userData.baseY + lift;
      });
    });
  }

  function highlight(id) {
    meshes.forEach((list, key) => {
      list.forEach((mesh) => {
        if (!mesh.material?.emissive) return;
        const on = key === id;
        mesh.material.emissive = mesh.material.emissive || new THREE.Color();
        mesh.material.emissive.set(on ? 0xffb703 : 0x000000);
        mesh.material.emissiveIntensity = on ? 0.85 : 0;
      });
    });
  }

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, false);
    const hit = hits.find((item) => item.object.userData?.id && !item.object.userData.ignore);
    if (!hit) return;
    select(hit.object.userData.id);
    onSelect(hit.object.userData.id);
  }

  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (canvas.dataset.dragged === "1") return;
    pick(event);
  });
  let downX = 0;
  let downY = 0;
  canvas.addEventListener("pointerdown", (event) => {
    downX = event.clientX;
    downY = event.clientY;
    canvas.dataset.dragged = "0";
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.buttons && Math.hypot(event.clientX - downX, event.clientY - downY) > 6) {
      canvas.dataset.dragged = "1";
    }
  });

  function frame() {
    const width = canvas.clientWidth || 600;
    const height = canvas.clientHeight || 420;
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    }
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function select(id) {
    state.selected = id;
    highlight(id);
  }

  rebuild();
  requestAnimationFrame(frame);
  const look = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  });
  look.observe(canvas.parentElement || canvas);

  return {
    setMode(mode) {
      state.mode = mode;
      if (mode === "rigid" && ["wearing", "binder", "tack", "prime", "base"].includes(state.selected)) {
        state.selected = "slab";
      }
      if (mode === "flex" && ["slab", "cushion", "joint"].includes(state.selected)) {
        state.selected = "wearing";
      }
      rebuild();
      onSelect(state.selected);
    },
    setBinder(on) {
      state.showBinder = on;
      if (!on && ["binder", "tack"].includes(state.selected)) state.selected = "wearing";
      rebuild();
      onSelect(state.selected);
    },
    setSelectedMaterial(on) {
      state.showSelected = on;
      if (!on && state.selected === "selected") state.selected = "subbase";
      rebuild();
      onSelect(state.selected);
    },
    setExplode(value) {
      state.exploded = value;
      applyExplode();
    },
    select,
    current() {
      return state.selected;
    },
    reset() {
      camera.position.copy(home);
      controls.target.set(0.4, 1.15, 0);
      controls.update();
    },
    face() {
      camera.position.set(0.2, 2.3, 11.5);
      controls.target.set(0, 1.3, 0);
      controls.update();
    },
  };
}
