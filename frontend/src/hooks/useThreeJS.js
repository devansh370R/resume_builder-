import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const useThreeJS = (canvasRef, type = 'hero') => {
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const nodesRef = useRef([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);
  const isContextLostRef = useRef(false);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.z = 15;

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;

    const nodes = [];
    const geometries = [
      new THREE.SphereGeometry(0.3, 32, 32),
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.OctahedronGeometry(0.4),
      new THREE.TetrahedronGeometry(0.4),
      new THREE.ConeGeometry(0.3, 0.6, 8),
    ];
    for (let i = 0; i < 34; i++) {
      const g = geometries[Math.floor(Math.random() * geometries.length)].clone();
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(Math.random() * 0.2 + 0.65, 0.7, 0.75),
        transparent: true,
        opacity: 0.6,
        wireframe: Math.random() > 0.5,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set((Math.random() - 0.5) * 50, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20);
      mesh.userData = { origin: mesh.position.clone(), rot: { x: (Math.random() - 0.5) * 0.02, y: (Math.random() - 0.5) * 0.02, z: (Math.random() - 0.5) * 0.02 }, float: Math.random() * 0.02 + 0.01 };
      nodes.push(mesh);
      scene.add(mesh);
    }
    nodesRef.current = nodes;

    const tick = () => {
      if (isContextLostRef.current) return;
      const t = performance.now() * 0.001;
      nodesRef.current.forEach((mesh, i) => {
        mesh.rotation.x += mesh.userData.rot.x;
        mesh.rotation.y += mesh.userData.rot.y;
        mesh.rotation.z += mesh.userData.rot.z;
        mesh.position.y = mesh.userData.origin.y + Math.sin(t * mesh.userData.float + i) * 2;
        mesh.position.x = mesh.userData.origin.x + mouseRef.current.x * 1.0;
        mesh.position.z = mesh.userData.origin.z + mouseRef.current.y * 0.5;
      });
      camera.position.x += (mouseRef.current.x * 2 - camera.position.x) * 0.05;
      camera.position.y += (-mouseRef.current.y * 2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    };

    window.addEventListener('resize', onResize, { passive: true });

    tick();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      if (scene) {
        scene.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach((mat) => mat.dispose());
            else child.material.dispose();
          }
        });
      }
      renderer.dispose();
    };
  }, [canvasRef, type]);

  return { mouseRef };
};

export default useThreeJS;
