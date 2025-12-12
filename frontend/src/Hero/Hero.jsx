// src/Hero/Hero.jsx
import React, { useRef, useEffect } from 'react';
import useThreeJS from '../hooks/useThreeJS';

const Hero = () => {
  const heroCanvasRef = useRef(null);
  const { mouseRef } = useThreeJS(heroCanvasRef, 'hero');

  useEffect(() => {
    const onMove = (e) => {
      if (mouseRef && mouseRef.current) {
        mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
      }
    };
    document.addEventListener('mousemove', onMove);
    return () => document.removeEventListener('mousemove', onMove);
  }, [mouseRef]);

  return (
    <div id="hero-bg-wrapper-8245">
      <canvas ref={heroCanvasRef} id="hero-canvas-8245" />
      
      <div id="floating-particles-8245" aria-hidden="true">
        <div id="particle-1-8245" />
        <div id="particle-2-8245" />
        <div id="particle-3-8245" />
        <div id="particle-4-8245" />
        <div id="particle-5-8245" />
      </div>
    </div>
  );
};

export default Hero;
