import React, { useState, useEffect, Suspense, useMemo, useRef } from "react";
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, PanResponder } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Canvas, useFrame } from "@react-three/fiber/native";
import { useGLTF, Environment } from "@react-three/drei/native";
import * as THREE from "three";
import ModelFallback from "./ModelFallback";
import { useTheme } from "../../hooks/useTheme";

function Model({ uri }) {
  const { scene } = useGLTF(uri);

  useMemo(() => {
    if (!scene) return;

    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        const oldMat = child.material;
        child.material = new THREE.MeshStandardMaterial({
          color: oldMat.color,
          map: oldMat.map,
          metalness: oldMat.metalness !== undefined ? oldMat.metalness : 0.5,
          roughness: oldMat.roughness !== undefined ? oldMat.roughness : 0.5,
          envMapIntensity: 1.5,
        });
      }
    });

    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    scene.position.sub(center);
    scene.scale.setScalar(2.0 / maxDim);
  }, [scene]);

  return <primitive object={scene} />;
}

function Turntable({ uri, rotationRef }) {
  const outerGroup = useRef();
  const innerGroup = useRef();

  useFrame(() => {
    if (outerGroup.current && innerGroup.current) {
      // Smooth interpolation for rotation
      outerGroup.current.rotation.y += (rotationRef.current.y - outerGroup.current.rotation.y) * 0.2;
      innerGroup.current.rotation.x += (rotationRef.current.x - innerGroup.current.rotation.x) * 0.2;
    }
  });

  return (
    <group ref={outerGroup}>
      <group ref={innerGroup}>
        <Model uri={uri} />
      </group>
    </group>
  );
}

function CameraRig({ zoomDistRef }) {
  useFrame(({ camera }) => {
    // Smoothly animate camera distance
    camera.position.z += (zoomDistRef.current - camera.position.z) * 0.15;
  });
  return null;
}

export default function ModelViewer({ uri, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Using React Native refs to bypass the JS Bridge drop events
  const rotationRef = useRef({ x: 0, y: 0 });
  const previousTouch = useRef({ x: 0, y: 0 });
  const zoomDistRef = useRef(5);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const touch = evt.nativeEvent.touches[0];
          previousTouch.current = { x: touch.pageX, y: touch.pageY };
        },
        onPanResponderMove: (evt) => {
          const touch = evt.nativeEvent.touches[0];
          if (!touch) return;
          const dx = touch.pageX - previousTouch.current.x;
          const dy = touch.pageY - previousTouch.current.y;

          rotationRef.current.y += dx * 0.01;
          rotationRef.current.x += dy * 0.01;

          // Clamp X rotation to prevent flipping upside down
          rotationRef.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotationRef.current.x));

          previousTouch.current = { x: touch.pageX, y: touch.pageY };
        },
      }),
    []
  );

  const handleZoom = (direction) => {
    if (direction === "in") {
      zoomDistRef.current = Math.max(2.0, zoomDistRef.current - 1.0);
    } else {
      zoomDistRef.current = Math.min(10.0, zoomDistRef.current + 1.0);
    }
  };

  if (!uri) return <ModelFallback />;

  return (
    <View style={[styles.container, style]}>
      <View style={StyleSheet.absoluteFillObject} {...panResponder.panHandlers}>
        <Canvas
          frameloop="always"
          camera={{ position: [0, 0, 5], fov: 45 }}
          gl={{ antialias: false, powerPreference: "high-performance" }}
          onCreated={(state) => {
            const _gl = state.gl.getContext();
            const pixelStorei = _gl.pixelStorei.bind(_gl);
            _gl.pixelStorei = function (...args) {
              const [parameter] = args;
              switch (parameter) {
                case _gl.UNPACK_FLIP_Y_WEBGL:
                  return pixelStorei(...args);
              }
            };
          }}
        >
          <color attach="background" args={[colors.backgroundAlt]} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 10, 7.5]} intensity={1.2} />

          <Suspense fallback={null}>
            <Environment preset="studio" />
            <Turntable uri={uri} rotationRef={rotationRef} />
          </Suspense>

          <CameraRig zoomDistRef={zoomDistRef} />
        </Canvas>
      </View>

      {/* Manual Zoom Controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => handleZoom("in")}>
          <Ionicons name="add" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.zoomBtn} onPress={() => handleZoom("out")}>
          <Ionicons name="remove" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      height: 280,
      backgroundColor: colors.backgroundAlt,
      borderRadius: 12,
      overflow: "hidden",
    },
    zoomControls: {
      position: "absolute",
      right: 12,
      top: 12,
      backgroundColor: colors.surface,
      borderRadius: 12,
      overflow: "hidden",
      elevation: 4,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
    },
    zoomBtn: {
      padding: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    zoomDivider: {
      height: 1,
      backgroundColor: colors.border,
    },
  });
