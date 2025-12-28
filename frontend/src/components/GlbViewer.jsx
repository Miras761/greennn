import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";

function FitToView({ url }) {
  const group = useRef();
  const { scene } = useGLTF(url, true);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    if (!group.current) return;

    const box = new THREE.Box3().setFromObject(group.current);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Center the model
    group.current.position.sub(center);

    // Scale to fit
    const maxAxis = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1.6 / maxAxis;
    group.current.scale.setScalar(scale);
  }, [url]);

  return <group ref={group}><primitive object={cloned} /></group>;
}

export function GlbViewer({ url }) {
  return (
    <div className="viewerWrap">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        camera={{ position: [2.2, 1.6, 2.2], fov: 50 }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 3]} intensity={1.0} />
        <Suspense fallback={null}>
          <Environment preset="city" />
          <FitToView url={url} />
        </Suspense>
        <OrbitControls enableDamping makeDefault />
      </Canvas>
    </div>
  );
}
