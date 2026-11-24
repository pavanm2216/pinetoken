import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { heroSlides } from "./data";

const CUBES = [
  { x: 10,  y: 10,  s: 72,  c: "#6366f1", rot: -8,  delay: "0s" },
  { x: 95,  y: 0,   s: 56,  c: "#8b5cf6", rot: 6,   delay: "0.4s" },
  { x: 170, y: 25,  s: 84,  c: "#06b6d4", rot: -5,  delay: "0.8s" },
  { x: 270, y: 5,   s: 62,  c: "#10b981", rot: 10,  delay: "0.2s" },
  { x: 350, y: 30,  s: 50,  c: "#3b82f6", rot: -12, delay: "0.6s" },
  { x: 0,   y: 105, s: 68,  c: "#3b82f6", rot: 7,   delay: "0.5s" },
  { x: 90,  y: 95,  s: 92,  c: "#8b5cf6", rot: -4,  delay: "0.1s" },
  { x: 200, y: 115, s: 78,  c: "#06b6d4", rot: 9,   delay: "0.7s" },
  { x: 305, y: 90,  s: 58,  c: "#6366f1", rot: -7,  delay: "0.3s" },
  { x: 380, y: 110, s: 66,  c: "#10b981", rot: 5,   delay: "0.9s" },
  { x: 30,  y: 210, s: 82,  c: "#10b981", rot: -10, delay: "0.4s" },
  { x: 130, y: 200, s: 62,  c: "#3b82f6", rot: 8,   delay: "0.6s" },
  { x: 230, y: 220, s: 88,  c: "#8b5cf6", rot: -3,  delay: "0s" },
  { x: 335, y: 195, s: 68,  c: "#06b6d4", rot: 11,  delay: "0.5s" },
  { x: 60,  y: 315, s: 58,  c: "#6366f1", rot: -9,  delay: "0.2s" },
  { x: 165, y: 305, s: 76,  c: "#10b981", rot: 6,   delay: "0.8s" },
  { x: 270, y: 325, s: 72,  c: "#3b82f6", rot: -5,  delay: "0.1s" },
  { x: 370, y: 300, s: 52,  c: "#8b5cf6", rot: 13,  delay: "0.7s" },
];

function TechIllustration() {
  return (
    <div className="relative w-[440px] h-[440px] shrink-0">
      {CUBES.map((cube, i) => (
        <div
          key={i}
          className="absolute rounded-xl"
          style={{
            left: cube.x,
            top: cube.y,
            width: cube.s,
            height: cube.s,
            background: `linear-gradient(135deg, ${cube.c}dd 0%, ${cube.c}55 100%)`,
            border: `1px solid ${cube.c}88`,
            boxShadow: `0 6px 24px ${cube.c}44`,
            transform: `rotate(${cube.rot}deg)`,
            animation: `floatCube 4s ease-in-out infinite`,
            animationDelay: cube.delay,
          }}
        />
      ))}
      {/* Floating dots */}
      {[
        { x: 15,  y: 55,  s: 8 },
        { x: 420, y: 140, s: 6 },
        { x: 8,   y: 270, s: 10 },
        { x: 415, y: 360, s: 7 },
        { x: 210, y: 395, s: 9 },
      ].map((d, i) => (
        <div
          key={`dot-${i}`}
          className="absolute rounded-full bg-white opacity-30"
          style={{ left: d.x, top: d.y, width: d.s, height: d.s }}
        />
      ))}
    </div>
  );
}

export function HeroSlider() {
  const [cur, setCur] = useState(0);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setCur((c) => (c + 1) % heroSlides.length);
      setAnimKey((k) => k + 1);
    }, 5500);
    return () => clearInterval(t);
  }, []);

  const goTo = (i: number) => {
    setCur(i);
    setAnimKey((k) => k + 1);
  };

  const slide = heroSlides[cur];

  return (
    <section id="home" className="relative min-h-[90vh] flex items-center overflow-hidden bg-[#1a1f3a]">

      {/* Dot grid background */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
        }}
      />

      {/* Large red diamond — left, partially off-screen */}
      <div
        className="absolute top-1/2 -translate-y-1/2 opacity-95 pointer-events-none"
        style={{
          left: "-90px",
          width: "560px",
          height: "560px",
          background: "linear-gradient(140deg, #c0001e 0%, #D80028 45%, #8b0000 100%)",
          clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
        }}
      />
      {/* Diamond outline ring */}
      <div
        className="absolute top-1/2 -translate-y-1/2 opacity-15 pointer-events-none"
        style={{
          left: "-65px",
          width: "610px",
          height: "610px",
          border: "2px solid #D80028",
          clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 sm:px-8 w-full py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center min-h-[72vh]">

          {/* Left — slide text */}
          <div
            key={animKey}
            className="relative z-10 pl-6 lg:pl-20 animate-slide-left"
          >
            <h1 className="text-[64px] md:text-[76px] lg:text-[88px] font-black text-white leading-[1.0] tracking-tight">
              {slide.title}
              <br />
              <span className="text-white">{slide.titleLine2}</span>
            </h1>

            <p className="mt-6 text-gray-300 text-[15px] leading-relaxed max-w-[420px]">
              {slide.desc}
            </p>

            <div className="mt-10">
              <a
                href="#services"
                className="inline-flex items-center px-9 py-4 bg-[#D80028] hover:bg-[#b8001f] text-white font-bold text-sm rounded tracking-wide transition-all duration-200 hover:shadow-2xl hover:shadow-red-900/50 hover:-translate-y-0.5"
              >
                {slide.cta}
              </a>
            </div>
          </div>

          {/* Right — 3D cubes illustration */}
          <div
            key={`ill-${animKey}`}
            className="hidden lg:flex items-center justify-center h-[480px] animate-slide-right"
          >
            <TechIllustration />
          </div>
        </div>

        {/* Prev arrow */}
        <button
          onClick={() => goTo((cur - 1 + heroSlides.length) % heroSlides.length)}
          className="absolute left-2 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full border-2 border-white/30 bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/25 hover:border-white/60 transition-all z-20"
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Next arrow */}
        <button
          onClick={() => goTo((cur + 1) % heroSlides.length)}
          className="absolute right-2 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full border-2 border-white/30 bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/25 hover:border-white/60 transition-all z-20"
          aria-label="Next slide"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Dot indicators */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`rounded-full transition-all duration-300 ${
                i === cur
                  ? "w-7 h-2.5 bg-[#D80028]"
                  : "w-2.5 h-2.5 bg-white/30 hover:bg-white/60"
              }`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
