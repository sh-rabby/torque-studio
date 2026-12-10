export default function SvgFilters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="liquify" x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
            numOctaves="2"
            seed="4"
            stitchTiles="stitch"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              dur="9s"
              values="0.012 0.018;0.02 0.013;0.012 0.018"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            id="disp"
            in="SourceGraphic"
            in2="noise"
            scale="17"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id="glassRefract" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.014 0.017"
            numOctaves="2"
            seed="11"
            stitchTiles="stitch"
            result="gn"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="gn"
            scale="28"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
