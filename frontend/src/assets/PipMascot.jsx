import React from 'react';

/**
 * Pip the Bunny – Craftly's Original Mascot
 * Consistent, adorable cartoon mascot with distinct poses and expressions.
 * 
 * Poses:
 * - 'welcome'   : Holding a welcome craft sign
 * - 'sitting'   : Sitting beside a laptop
 * - 'happy'     : Leaping with joy and confetti (success)
 * - 'confused'  : Tilted head, question mark, dropped yarn (error)
 * - 'artist'    : Holding a paintbrush and palette
 * - 'customer'  : Holding a cute craft shopping bag
 * - 'frame'     : Holding a pastel picture frame (for empty avatar)
 * - 'camera'    : Holding a pastel craft camera (for image uploads)
 */
export default function PipMascot({ pose = 'welcome', size = 180, className = '' }) {
  // Common colors
  const furLight = "#FFF9F2";
  const furShade = "#F5EBE1";
  const earInner = "#FFD3D5";
  const cheekPink = "#FFAAA6";
  const eyeDark = "#2D3436";
  const apronMint = "#BBE1D4";
  const apronPocket = "#9ED1C0";
  const apronStrap = "#88C5B2";
  const pastelPurple = "#D8B4F8";
  const woodBrown = "#E8C497";
  const woodDark = "#C99A65";

  if (pose === 'frame') {
    // Pip holding a picture frame (default avatar)
    return (
      <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <style>{`
          .pip-float { animation: pipHover 3s ease-in-out infinite; }
          @keyframes pipHover {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
          }
        `}</style>
        <g className="pip-float">
          {/* Shadow */}
          <ellipse cx="120" cy="220" rx="60" ry="10" fill="#E8DED2" opacity="0.6" />

          {/* Left Ear */}
          <ellipse cx="90" cy="48" rx="14" ry="38" transform="rotate(-15 90 48)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="91" cy="51" rx="8" ry="26" transform="rotate(-15 91 51)" fill={earInner} />

          {/* Right Ear */}
          <ellipse cx="150" cy="50" rx="14" ry="38" transform="rotate(16 150 50)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="149" cy="53" rx="8" ry="26" transform="rotate(16 149 53)" fill={earInner} />

          {/* Head */}
          <circle cx="120" cy="105" r="46" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />

          {/* Cheeks */}
          <circle cx="80" cy="114" r="14" fill={furLight} />
          <circle cx="160" cy="114" r="14" fill={furLight} />
          <circle cx="88" cy="116" r="9" fill={cheekPink} opacity="0.75" />
          <circle cx="152" cy="116" r="9" fill={cheekPink} opacity="0.75" />

          {/* Eyes */}
          <circle cx="98" cy="102" r="6" fill={eyeDark} />
          <circle cx="100.5" cy="99.5" r="2.2" fill="#FFFFFF" />
          <circle cx="97" cy="104" r="1" fill="#FFFFFF" />

          <circle cx="142" cy="102" r="6" fill={eyeDark} />
          <circle cx="144.5" cy="99.5" r="2.2" fill="#FFFFFF" />
          <circle cx="141" cy="104" r="1" fill="#FFFFFF" />

          {/* Cute Nose and Smile */}
          <path d="M117 110 C119 108, 121 108, 123 110 L120 113 Z" fill="#FF8BA7" />
          <path d="M116 115 C118 118, 120 118, 120 115 C120 118, 122 118, 124 115" stroke={eyeDark} strokeWidth="2" strokeLinecap="round" />

          {/* Body */}
          <path d="M92 142 Q82 192 102 192 L138 192 Q158 192 148 142 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <path d="M98 146 Q92 188 107 188 L133 188 Q148 188 142 146 Z" fill={apronMint} />

          {/* Picture Frame */}
          <rect x="52" y="132" width="136" height="78" rx="8" fill="#FFDAC1" stroke="#E6A888" strokeWidth="3" />
          <rect x="62" y="142" width="116" height="58" rx="5" fill="#FFFDF8" stroke="#E6D3C0" strokeWidth="1.5" />
          {/* Inner frame mini artwork: mountain & sun craft */}
          <circle cx="120" cy="156" r="10" fill="#FFD166" />
          <polygon points="76,192 98,168 120,192" fill="#B5EAD7" />
          <polygon points="112,192 136,162 164,192" fill="#C7CEEA" />

          {/* Paws gripping frame */}
          <ellipse cx="64" cy="150" rx="8" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="176" cy="150" rx="8" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

          {/* Feet */}
          <ellipse cx="105" cy="194" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="135" cy="194" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        </g>
      </svg>
    );
  }

  if (pose === 'camera') {
    // Pip holding a cute camera for image upload
    return (
      <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <style>{`
          .pip-flash { animation: flashPulse 2s infinite; }
          @keyframes flashPulse {
            0%, 80%, 100% { opacity: 0; transform: scale(0.6); }
            85% { opacity: 1; transform: scale(1.2); }
          }
        `}</style>
        {/* Flash Sparkle */}
        <polygon className="pip-flash" points="80,135 83,142 90,142 85,147 87,154 80,150 73,154 75,147 70,142 77,142" fill="#FFD166" style={{ transformOrigin: "80px 145px" }} />

        {/* Shadow */}
        <ellipse cx="120" cy="218" rx="65" ry="10" fill="#E8DED2" opacity="0.6" />

        {/* Ears */}
        <ellipse cx="88" cy="48" rx="14" ry="38" transform="rotate(-15 88 48)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <ellipse cx="89" cy="51" rx="8" ry="26" transform="rotate(-15 89 51)" fill={earInner} />
        <ellipse cx="152" cy="50" rx="14" ry="38" transform="rotate(16 152 50)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <ellipse cx="151" cy="53" rx="8" ry="26" transform="rotate(16 151 53)" fill={earInner} />

        {/* Head */}
        <circle cx="120" cy="108" r="46" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        {/* Cheeks */}
        <circle cx="80" cy="116" r="14" fill={furLight} />
        <circle cx="160" cy="116" r="14" fill={furLight} />
        <circle cx="88" cy="118" r="9" fill={cheekPink} opacity="0.75" />
        <circle cx="152" cy="118" r="9" fill={cheekPink} opacity="0.75" />

        {/* Winking Left Eye, Round Right Eye */}
        <path d="M92 104 Q98 98 104 104" stroke={eyeDark} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <circle cx="142" cy="104" r="6" fill={eyeDark} />
        <circle cx="144.5" cy="101.5" r="2.2" fill="#FFFFFF" />

        {/* Nose & Smile */}
        <path d="M117 112 C119 110, 121 110, 123 112 L120 115 Z" fill="#FF8BA7" />
        <path d="M116 117 C118 120, 120 120, 120 117 C120 120, 122 120, 124 117" stroke={eyeDark} strokeWidth="2" strokeLinecap="round" />

        {/* Body & Apron */}
        <path d="M92 148 Q82 198 102 198 L138 198 Q158 198 148 148 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <path d="M98 152 Q92 194 107 194 L133 194 Q148 194 142 152 Z" fill={apronMint} />

        {/* Cute Pastel Camera */}
        <path d="M106 142 C106 130, 134 130, 134 142" stroke="#B388FF" strokeWidth="2" fill="none" />
        <rect x="75" y="146" width="90" height="52" rx="10" fill="#D8B4F8" stroke="#B388FF" strokeWidth="2.5" />
        {/* Flash Module */}
        <rect x="85" y="140" width="18" height="8" rx="2" fill="#FFEAA7" stroke="#E6D3C0" strokeWidth="1" />
        {/* Lens */}
        <circle cx="120" cy="172" r="18" fill="#FFF" stroke="#B388FF" strokeWidth="2.5" />
        <circle cx="120" cy="172" r="13" fill="#6C5CE7" />
        <circle cx="116" cy="168" r="4" fill="#FFF" opacity="0.8" />

        {/* Paws holding camera */}
        <ellipse cx="78" cy="165" rx="8" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="162" cy="165" rx="8" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

        {/* Feet */}
        <ellipse cx="105" cy="200" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="135" cy="200" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
      </svg>
    );
  }

  if (pose === 'sitting') {
    // Pip sitting beside a cute pastel laptop
    return (
      <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <style>{`
          .pip-bounce { animation: pipFloat 3s ease-in-out infinite; }
          .pip-blink { animation: pipBlink 4s infinite; }
          @keyframes pipFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
          }
          @keyframes pipBlink {
            0%, 96%, 100% { transform: scaleY(1); }
            98% { transform: scaleY(0.1); }
          }
        `}</style>
        <g className="pip-bounce">
          {/* Shadow */}
          <ellipse cx="120" cy="215" rx="75" ry="12" fill="#E8DED2" opacity="0.6" />

          {/* Left Ear */}
          <ellipse cx="88" cy="50" rx="14" ry="38" transform="rotate(-14 88 50)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="89" cy="53" rx="8" ry="26" transform="rotate(-14 89 53)" fill={earInner} />

          {/* Right Ear */}
          <ellipse cx="148" cy="52" rx="14" ry="38" transform="rotate(18 148 52)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="147" cy="55" rx="8" ry="26" transform="rotate(18 147 55)" fill={earInner} />

          {/* Head */}
          <circle cx="118" cy="115" r="48" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />

          {/* Fluffy Cheeks */}
          <circle cx="78" cy="124" r="14" fill={furLight} />
          <circle cx="158" cy="124" r="14" fill={furLight} />
          <circle cx="88" cy="126" r="9" fill={cheekPink} opacity="0.65" />
          <circle cx="148" cy="126" r="9" fill={cheekPink} opacity="0.65" />

          {/* Eyes (Blinking) */}
          <g className="pip-blink" style={{ transformOrigin: "118px 112px" }}>
            <circle cx="98" cy="112" r="5.5" fill={eyeDark} />
            <circle cx="100" cy="110" r="2" fill="#FFFFFF" />
            <circle cx="138" cy="112" r="5.5" fill={eyeDark} />
            <circle cx="140" cy="110" r="2" fill="#FFFFFF" />
          </g>

          {/* Cute Nose and Smile */}
          <path d="M115 120 C117 118, 119 118, 121 120 L118 123 Z" fill="#FF8BA7" />
          <path d="M114 125 C116 128, 118 128, 118 125 C118 128, 120 128, 122 125" stroke={eyeDark} strokeWidth="2" strokeLinecap="round" />

          {/* Body with Apron */}
          <path d="M90 155 Q80 205 100 205 L136 205 Q156 205 146 155 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <path d="M96 160 Q90 202 105 202 L131 202 Q146 202 140 160 Z" fill={apronMint} />
          <rect x="108" y="175" width="20" height="16" rx="4" fill={apronPocket} />
          <path d="M118 180 C116 178, 114 180, 116 183 L118 186 L120 183 C122 180, 120 178, 118 180 Z" fill="#FF8BA7" />

          {/* Paws */}
          <ellipse cx="98" cy="178" rx="8" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="138" cy="178" rx="8" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

          {/* Laptop */}
          <rect x="75" y="165" width="48" height="32" rx="3" fill="#D8B4F8" stroke="#B897D8" strokeWidth="2" transform="rotate(-8 75 165)" />
          <circle cx="94" cy="176" r="3" fill="#FFF" />
          <polygon points="68,198 128,193 134,204 74,208" fill="#F1E8FA" stroke="#B897D8" strokeWidth="1.5" />
          <line x1="78" y1="200" x2="124" y2="196" stroke="#C9B1E6" strokeWidth="1.5" />

          {/* Mug */}
          <rect x="150" y="184" width="16" height="18" rx="3" fill="#FFDAC1" stroke="#E6B898" strokeWidth="1.5" />
          <path d="M166 189 C170 189 170 195 166 195" stroke="#E6B898" strokeWidth="1.5" fill="none" />
          <path d="M156 179 Q158 174 156 170" stroke="#FFDAC1" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M160 178 Q162 173 160 168" stroke="#FFDAC1" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    );
  }

  if (pose === 'happy') {
    // Pip celebrating
    return (
      <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <style>{`
          .pip-happy-jump { animation: pipJump 1.2s ease-in-out infinite; }
          .pip-sparkle { animation: pipTwinkle 1.5s ease-in-out infinite alternate; }
          @keyframes pipJump {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-10px) scale(1.02); }
          }
          @keyframes pipTwinkle {
            0% { opacity: 0.3; transform: scale(0.8); }
            100% { opacity: 1; transform: scale(1.2); }
          }
        `}</style>
        <g className="pip-sparkle">
          <circle cx="45" cy="65" r="4" fill="#FFD166" />
          <rect x="65" y="40" width="7" height="7" rx="1.5" fill="#FF9AA2" transform="rotate(25 65 40)" />
          <circle cx="185" cy="55" r="5" fill="#B5EAD7" />
          <rect x="170" y="80" width="8" height="8" rx="1.5" fill="#C7CEEA" transform="rotate(45 170 80)" />
          <polygon points="120,25 123,32 130,32 125,37 127,44 120,40 113,44 115,37 110,32 117,32" fill="#FFD166" />
        </g>
        <g className="pip-happy-jump">
          <ellipse cx="120" cy="215" rx="60" ry="10" fill="#E8DED2" opacity="0.6" />
          <ellipse cx="85" cy="55" rx="14" ry="40" transform="rotate(-22 85 55)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="86" cy="58" rx="8" ry="28" transform="rotate(-22 86 58)" fill={earInner} />
          <ellipse cx="155" cy="55" rx="14" ry="40" transform="rotate(22 155 55)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="154" cy="58" rx="8" ry="28" transform="rotate(22 154 58)" fill={earInner} />

          <circle cx="120" cy="115" r="48" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <circle cx="80" cy="124" r="14" fill={furLight} />
          <circle cx="160" cy="124" r="14" fill={furLight} />
          <circle cx="90" cy="125" r="9" fill={cheekPink} opacity="0.8" />
          <circle cx="150" cy="125" r="9" fill={cheekPink} opacity="0.8" />

          <path d="M92 110 Q98 102 104 110" stroke={eyeDark} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M136 110 Q142 102 148 110" stroke={eyeDark} strokeWidth="3" strokeLinecap="round" fill="none" />

          <path d="M117 118 C119 116, 121 116, 123 118 L120 121 Z" fill="#FF8BA7" />
          <path d="M112 122 Q120 136 128 122 Z" fill="#FF6B81" stroke={eyeDark} strokeWidth="2" strokeLinejoin="round" />
          <path d="M115 127 Q120 132 125 127" fill="#FF9AA2" />

          <path d="M92 152 Q82 202 102 202 L138 202 Q158 202 148 152 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <path d="M98 156 Q92 198 107 198 L133 198 Q148 198 142 156 Z" fill={apronMint} />
          <circle cx="120" cy="177" r="7" fill={pastelPurple} />

          <ellipse cx="68" cy="130" rx="10" ry="8" transform="rotate(-40 68 130)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="172" cy="130" rx="10" ry="8" transform="rotate(40 172 130)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="104" cy="204" rx="12" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="136" cy="204" rx="12" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        </g>
      </svg>
    );
  }

  if (pose === 'confused') {
    // Pip confused for errors
    return (
      <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <style>{`
          .pip-wobble { animation: pipWobble 4s ease-in-out infinite; }
          @keyframes pipWobble {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-2deg); }
            75% { transform: rotate(2deg); }
          }
        `}</style>
        <g className="pip-wobble" style={{ transformOrigin: "120px 180px" }}>
          <ellipse cx="120" cy="215" rx="65" ry="11" fill="#E8DED2" opacity="0.6" />
          <path d="M96 68 C80 60, 60 75, 62 95 C63 105, 75 105, 82 92 C88 82, 94 75, 96 68 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <path d="M88 74 C78 68, 68 80, 70 92 C72 96, 78 94, 82 86 Z" fill={earInner} />
          <ellipse cx="150" cy="50" rx="14" ry="38" transform="rotate(16 150 50)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <ellipse cx="149" cy="53" rx="8" ry="26" transform="rotate(16 149 53)" fill={earInner} />
          <text x="175" y="45" fill="#FF758F" fontSize="28" fontWeight="bold" fontFamily="Quicksand, sans-serif">?</text>

          <circle cx="118" cy="115" r="48" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <circle cx="78" cy="124" r="14" fill={furLight} />
          <circle cx="158" cy="124" r="14" fill={furLight} />
          <circle cx="88" cy="126" r="9" fill={cheekPink} opacity="0.5" />
          <circle cx="148" cy="126" r="9" fill={cheekPink} opacity="0.5" />

          <circle cx="98" cy="110" r="6.5" fill={eyeDark} />
          <circle cx="100" cy="108" r="2.5" fill="#FFF" />
          <ellipse cx="138" cy="112" rx="4.5" ry="5.5" fill={eyeDark} />
          <circle cx="139" cy="110" r="1.5" fill="#FFF" />
          <path d="M72 102 C70 97, 74 93, 76 96 C78 99, 74 104, 72 102 Z" fill="#89CFF0" />

          <path d="M115 119 C117 117, 119 117, 121 119 L118 122 Z" fill="#FF8BA7" />
          <path d="M110 126 Q115 123 120 126 Q125 129 128 125" stroke={eyeDark} strokeWidth="2.2" strokeLinecap="round" fill="none" />

          <path d="M90 152 Q80 202 100 202 L136 202 Q156 202 146 152 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
          <path d="M96 158 Q90 198 105 198 L131 198 Q146 198 140 158 Z" fill={apronMint} />
          <ellipse cx="78" cy="138" rx="8" ry="9" transform="rotate(-30 78 138)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
          <ellipse cx="138" cy="165" rx="8" ry="8" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

          <circle cx="160" cy="195" r="14" fill="#FFB7B2" stroke="#E59994" strokeWidth="1.5" />
          <path d="M152 190 Q160 195 168 190 M154 200 Q162 195 166 202" stroke="#FFF" strokeWidth="1.5" fill="none" />
          <path d="M172 202 Q185 208 195 204" stroke="#FFB7B2" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    );
  }

  if (pose === 'artist') {
    // Artist badge
    return (
      <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <circle cx="100" cy="100" r="95" fill="#FBF3FF" stroke="#E6D3F8" strokeWidth="2" />
        <ellipse cx="76" cy="45" rx="11" ry="30" transform="rotate(-15 76 45)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="77" cy="47" rx="6" ry="20" transform="rotate(-15 77 47)" fill={earInner} />
        <ellipse cx="124" cy="45" rx="11" ry="30" transform="rotate(15 124 45)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="123" cy="47" rx="6" ry="20" transform="rotate(15 123 47)" fill={earInner} />

        <circle cx="100" cy="98" r="40" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <circle cx="78" cy="106" r="7" fill={cheekPink} opacity="0.7" />
        <circle cx="122" cy="106" r="7" fill={cheekPink} opacity="0.7" />
        <circle cx="88" cy="96" r="4.5" fill={eyeDark} />
        <circle cx="90" cy="94" r="1.5" fill="#FFF" />
        <circle cx="112" cy="96" r="4.5" fill={eyeDark} />
        <circle cx="114" cy="94" r="1.5" fill="#FFF" />
        <path d="M98 102 C99 101, 101 101, 102 102 L100 104 Z" fill="#FF8BA7" />
        <path d="M96 106 Q100 110 104 106" stroke={eyeDark} strokeWidth="1.8" strokeLinecap="round" fill="none" />

        <ellipse cx="100" cy="68" rx="30" ry="12" transform="rotate(-8 100 68)" fill="#D8B4F8" stroke="#B897D8" strokeWidth="1.5" />
        <circle cx="97" cy="56" r="3" fill="#D8B4F8" />

        <path d="M80 134 Q70 170 86 170 L114 170 Q130 170 120 134 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <path d="M84 138 Q78 168 90 168 L110 168 Q122 168 116 138 Z" fill={apronMint} />

        <line x1="126" y1="135" x2="152" y2="95" stroke="#C99A65" strokeWidth="4" strokeLinecap="round" />
        <polygon points="152,95 156,88 160,94" fill="#C9B1E6" />
        <ellipse cx="122" cy="130" rx="7" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="1.5" />

        <path d="M60 130 C50 140, 52 160, 68 158 C74 158, 80 152, 78 144 C76 134, 68 126, 60 130 Z" fill="#F7D8BA" stroke="#DBB086" strokeWidth="1.5" />
        <circle cx="62" cy="140" r="3" fill="#FF6B6B" />
        <circle cx="68" cy="148" r="3" fill="#4D96FF" />
        <circle cx="60" cy="150" r="3" fill="#6BCB77" />
        <ellipse cx="78" cy="142" rx="6" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="1.5" />
      </svg>
    );
  }

  if (pose === 'customer') {
    // Customer badge
    return (
      <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <circle cx="100" cy="100" r="95" fill="#FFF4F0" stroke="#FFE0D6" strokeWidth="2" />
        <ellipse cx="76" cy="45" rx="11" ry="30" transform="rotate(-15 76 45)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="77" cy="47" rx="6" ry="20" transform="rotate(-15 77 47)" fill={earInner} />
        <ellipse cx="124" cy="45" rx="11" ry="30" transform="rotate(15 124 45)" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="123" cy="47" rx="6" ry="20" transform="rotate(15 123 47)" fill={earInner} />

        <circle cx="100" cy="98" r="40" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <circle cx="78" cy="106" r="7" fill={cheekPink} opacity="0.7" />
        <circle cx="122" cy="106" r="7" fill={cheekPink} opacity="0.7" />
        <circle cx="88" cy="96" r="4.5" fill={eyeDark} />
        <circle cx="90" cy="94" r="1.5" fill="#FFF" />
        <circle cx="112" cy="96" r="4.5" fill={eyeDark} />
        <circle cx="114" cy="94" r="1.5" fill="#FFF" />
        <path d="M98 102 C99 101, 101 101, 102 102 L100 104 Z" fill="#FF8BA7" />
        <path d="M96 106 Q100 110 104 106" stroke={eyeDark} strokeWidth="1.8" strokeLinecap="round" fill="none" />

        <path d="M68 65 Q60 60 64 70 Z M68 65 Q60 70 64 60 Z" fill="#FF8BA7" />
        <circle cx="67" cy="65" r="3" fill="#FFD166" />

        <path d="M80 134 Q70 170 86 170 L114 170 Q130 170 120 134 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

        <path d="M110 130 C110 122, 126 122, 126 130" stroke="#FFAB76" strokeWidth="2.5" fill="none" />
        <rect x="105" y="130" width="28" height="32" rx="4" fill="#FFD3B5" stroke="#FFAA76" strokeWidth="1.5" />
        <path d="M119 142 C116 139, 113 142, 116 146 L119 150 L122 146 C125 142, 122 139, 119 142 Z" fill="#FF6B81" />

        <ellipse cx="86" cy="136" rx="7" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="1.5" />
        <ellipse cx="114" cy="132" rx="6" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="1.5" />
      </svg>
    );
  }

  // DEFAULT: 'welcome' pose holding a wooden craft welcome board
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <style>{`
        .pip-wave { animation: pipFloat 3.2s ease-in-out infinite; }
        .pip-twinkle { animation: starPulse 2s ease-in-out infinite alternate; }
        @keyframes pipFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes starPulse {
          0% { transform: scale(0.9); opacity: 0.5; }
          100% { transform: scale(1.15); opacity: 1; }
        }
      `}</style>
      <g className="pip-twinkle">
        <polygon points="35,45 37,49 42,49 38,52 40,57 35,54 30,57 32,52 28,49 33,49" fill="#FFD166" />
        <circle cx="205" cy="50" r="4" fill="#B5EAD7" />
        <polygon points="205,100 207,104 212,104 208,107 210,112 205,109 200,112 202,107 198,104 203,104" fill="#D8B4F8" />
        <circle cx="30" cy="120" r="3.5" fill="#FFB7B2" />
      </g>

      <g className="pip-wave">
        <ellipse cx="120" cy="220" rx="70" ry="10" fill="#E8DED2" opacity="0.6" />

        <ellipse cx="88" cy="48" rx="14" ry="38" transform="rotate(-15 88 48)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <ellipse cx="89" cy="51" rx="8" ry="26" transform="rotate(-15 89 51)" fill={earInner} />
        <ellipse cx="152" cy="50" rx="14" ry="38" transform="rotate(16 152 50)" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <ellipse cx="151" cy="53" rx="8" ry="26" transform="rotate(16 151 53)" fill={earInner} />

        <circle cx="120" cy="110" r="46" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <circle cx="80" cy="118" r="14" fill={furLight} />
        <circle cx="160" cy="118" r="14" fill={furLight} />
        <circle cx="88" cy="120" r="9" fill={cheekPink} opacity="0.75" />
        <circle cx="152" cy="120" r="9" fill={cheekPink} opacity="0.75" />

        <circle cx="98" cy="106" r="6" fill={eyeDark} />
        <circle cx="100.5" cy="103.5" r="2.2" fill="#FFFFFF" />
        <circle cx="97" cy="108" r="1" fill="#FFFFFF" />
        <circle cx="142" cy="106" r="6" fill={eyeDark} />
        <circle cx="144.5" cy="103.5" r="2.2" fill="#FFFFFF" />
        <circle cx="141" cy="108" r="1" fill="#FFFFFF" />

        <path d="M117 114 C119 112, 121 112, 123 114 L120 117 Z" fill="#FF8BA7" />
        <path d="M116 119 C118 122, 120 122, 120 119 C120 122, 122 122, 124 119" stroke={eyeDark} strokeWidth="2" strokeLinecap="round" />

        <path d="M92 148 Q82 198 102 198 L138 198 Q158 198 148 148 Z" fill={furLight} stroke="#E3D1C0" strokeWidth="2.5" />
        <path d="M98 152 Q92 194 107 194 L133 194 Q148 194 142 152 Z" fill={apronMint} />
        <rect x="110" y="168" width="20" height="15" rx="3" fill={apronPocket} />
        <circle cx="120" cy="175" r="2.5" fill="#FFD166" />

        <rect x="45" y="150" width="150" height="46" rx="10" fill={woodBrown} stroke={woodDark} strokeWidth="2.5" />
        <rect x="50" y="155" width="140" height="36" rx="7" fill="#FFF9ED" />
        <text x="120" y="174" textAnchor="middle" fill="#6B4B3E" fontSize="13" fontWeight="bold" fontFamily="Fredoka, sans-serif" letterSpacing="0.5">
          WELCOME TO
        </text>
        <text x="120" y="186" textAnchor="middle" fill="#E86A8D" fontSize="11" fontWeight="bold" fontFamily="Fredoka, sans-serif" letterSpacing="1">
          CRAFTLY! 
        </text>

        <ellipse cx="62" cy="155" rx="9" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="178" cy="155" rx="9" ry="7" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />

        <ellipse cx="105" cy="200" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
        <ellipse cx="135" cy="200" rx="11" ry="6" fill={furLight} stroke="#E3D1C0" strokeWidth="2" />
      </g>
    </svg>
  );
}
