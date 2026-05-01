import React from 'react';
import { View, StyleSheet } from 'react-native';
// ModelControls is rendered as a transparent overlay on top of the GLView.
// Gesture handling for pan (rotate), pinch (zoom), and two-finger drag (pan)
// is handled directly inside ModelViewer.js via PanResponder for simplicity.
// This component is a reserved slot for future gesture overlay UI (e.g., hint text).

export default function ModelControls({ children }) {
  return <View style={styles.overlay} pointerEvents="box-none">{children}</View>;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
});
