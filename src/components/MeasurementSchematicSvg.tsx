import React from 'react';
import { MeasurementParameterId } from '../data/measurementMethodologies';

interface MeasurementSchematicSvgProps {
  parameterId: MeasurementParameterId;
}

export const MeasurementSchematicSvg: React.FC<MeasurementSchematicSvgProps> = ({
  parameterId,
}) => {
  const boneFillClass = 'fill-slate-200 dark:fill-slate-800 stroke-slate-500 dark:stroke-slate-400';
  const boxClass = 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700';

  switch (parameterId) {
    case 'cdi':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma Caton–Deschampsova indexu (CDI = AT / AP)"
        >
          {/* Distal femur (lateral view, 30 deg flexion) */}
          <path
            d="M 105 14 L 148 14 L 154 78 C 156 102, 134 116, 114 112 C 96 108, 92 88, 98 68 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          {/* Trochlear cartilage */}
          <path
            d="M 98 70 C 93 90, 99 107, 115 111"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Proximal tibia */}
          <path
            d="M 78 122 L 166 128 L 162 174 L 94 174 L 84 136 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          {/* Tibial plateau superior margin */}
          <line x1="78" y1="122" x2="152" y2="127" stroke="var(--ot-accent-teal)" strokeWidth="2" />
          {/* Patella */}
          <path
            d="M 54 44 C 64 38, 76 42, 78 56 C 80 72, 74 90, 62 96 C 50 94, 46 72, 54 44 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          {/* Patellar articular surface (AP) */}
          <path
            d="M 76 52 C 79 68, 75 82, 68 90"
            fill="none"
            stroke="var(--ot-accent-blue)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Patellar tendon */}
          <line
            x1="59"
            y1="95"
            x2="86"
            y2="145"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="3"
            strokeDasharray="3 2"
          />

          {/* Measurement line AP (articular surface length) */}
          <line x1="79" y1="51" x2="71" y2="91" stroke="var(--ot-accent-blue)" strokeWidth="2" />
          <circle cx="79" cy="51" r="2.5" fill="var(--ot-accent-blue)" />
          <circle cx="71" cy="91" r="2.5" fill="var(--ot-accent-blue)" />

          {/* Measurement line AT (distal articular pole to anterior-superior tibial plateau) */}
          <line x1="71" y1="91" x2="78" y2="122" stroke="var(--ot-accent-teal)" strokeWidth="2.2" />
          <circle cx="78" cy="122" r="2.8" fill="var(--ot-accent-teal)" />

          {/* Labels */}
          <text x="14" y="20" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            Bočný RTG / sagitální MRI (30° flexe)
          </text>
          <text x="20" y="74" fontSize="10" fontWeight="700" fill="var(--ot-accent-blue)">
            AP (kloubní
          </text>
          <text x="20" y="85" fontSize="10" fontWeight="700" fill="var(--ot-accent-blue)">
            plocha)
          </text>
          <line
            x1="54"
            y1="74"
            x2="73"
            y2="71"
            stroke="var(--ot-accent-blue)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          <text x="10" y="114" fontSize="10" fontWeight="700" fill="var(--ot-accent-teal)">
            AT (pól → plató)
          </text>
          <line
            x1="62"
            y1="110"
            x2="73"
            y2="107"
            stroke="var(--ot-accent-teal)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          <rect x="172" y="34" width="96" height="46" rx="4" className={boxClass} />
          <text x="180" y="51" fontSize="10.5" fontWeight="700" fill="var(--ot-accent-blue)">
            CDI = AT / AP
          </text>
          <text x="180" y="65" fontSize="9.5" fill="var(--ot-text-secondary)">
            Norma: 0,80–1,20
          </text>
          <text x="180" y="75" fontSize="9.5" className="fill-red-700 dark:fill-red-400">
            Alta &gt; 1,20 (≥ 1,30)
          </text>
        </svg>
      );

    case 'tt_tg':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma TT–TG vzdálenosti na axiálním CT/MRI"
        >
          <path
            d="M 55 82 C 52 54, 72 38, 96 42 C 110 44, 122 54, 134 54 C 146 54, 160 40, 182 36 C 206 34, 224 54, 220 84 C 216 112, 194 126, 174 118 C 160 112, 152 104, 136 104 C 120 104, 110 114, 94 120 C 74 126, 58 108, 55 82 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 94 43 C 112 46, 122 56, 134 56 C 146 56, 160 42, 184 37"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
          />
          <path
            d="M 74 134 C 95 150, 138 156, 166 154 C 186 152, 206 138, 212 122"
            fill="none"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="1.4"
            strokeDasharray="4 2"
          />
          <circle cx="174" cy="148" r="4" fill="var(--ot-accent-blue)" />
          <text x="182" y="152" fontSize="9.5" fontWeight="700" fill="var(--ot-accent-blue)">
            TT (úpon / hrbol)
          </text>

          <line x1="60" y1="122" x2="216" y2="122" stroke="var(--ot-accent-teal)" strokeWidth="1.8" />
          <circle cx="92" cy="122" r="2.5" fill="var(--ot-accent-teal)" />
          <circle cx="182" cy="122" r="2.5" fill="var(--ot-accent-teal)" />
          <text x="62" y="133" fontSize="9" fontWeight="600" fill="var(--ot-accent-teal)">
            PCL (zadní bikondylární linie)
          </text>

          <circle cx="134" cy="56" r="3.5" fill="var(--ot-accent-blue)" />
          <text x="115" y="45" fontSize="9.5" fontWeight="700" fill="var(--ot-accent-blue)">
            TG (dno sulku)
          </text>
          <line
            x1="134"
            y1="56"
            x2="134"
            y2="165"
            stroke="var(--ot-accent-blue)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <line
            x1="174"
            y1="148"
            x2="174"
            y2="165"
            stroke="var(--ot-accent-blue)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />

          <line x1="134" y1="162" x2="174" y2="162" stroke="var(--ot-accent-blue)" strokeWidth="2.2" />
          <text x="116" y="176" fontSize="10" fontWeight="700" fill="var(--ot-accent-blue)">
            TT–TG (mm)
          </text>

          <text x="12" y="17" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            Superpozice axiálních řezů (extenze)
          </text>
          <text x="12" y="29" fontSize="9" fill="var(--ot-text-secondary)">
            CT (kost): ≥ 20 mm · MRI (chrupavka/šlacha): ≥ 15 mm
          </text>
        </svg>
      );

    case 'sa':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma úhlu sulku (Sulcus angle, SA) na MPR axiální MRI"
        >
          <path
            d="M 48 102 C 44 64, 72 44, 102 52 C 118 56, 128 66, 140 66 C 154 66, 168 46, 198 42 C 224 40, 238 68, 234 106 C 230 138, 204 150, 180 140 C 164 134, 152 126, 140 126 C 126 126, 114 136, 96 142 C 72 148, 52 130, 48 102 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 88 50 C 108 52, 124 68, 140 68 C 158 68, 178 46, 202 42"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          <line x1="140" y1="68" x2="88" y2="50" stroke="var(--ot-accent-blue)" strokeWidth="2.2" />
          <line x1="140" y1="68" x2="202" y2="42" stroke="var(--ot-accent-blue)" strokeWidth="2.2" />
          <circle cx="88" cy="50" r="3" fill="var(--ot-accent-blue)" />
          <circle cx="140" cy="68" r="3.5" fill="var(--ot-accent-teal)" />
          <circle cx="202" cy="42" r="3" fill="var(--ot-accent-blue)" />

          <path
            d="M 114 59 A 28 28 0 0 1 165 57"
            fill="none"
            stroke="var(--ot-accent-blue)"
            strokeWidth="1.8"
          />

          <text x="12" y="18" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            MPR axiální MRI (1. řez s úplnou chrupavkou)
          </text>
          <text x="131" y="48" fontSize="11" fontWeight="700" fill="var(--ot-accent-blue)">
            SA
          </text>
          <text x="64" y="40" fontSize="9" fontWeight="600" fill="var(--ot-text-secondary)">
            Med. faceta
          </text>
          <text x="180" y="34" fontSize="9" fontWeight="600" fill="var(--ot-text-secondary)">
            Lat. faceta
          </text>
          <text x="98" y="88" fontSize="9" fontWeight="600" fill="var(--ot-accent-teal)">
            Dno sulku
          </text>

          <rect x="38" y="152" width="204" height="24" rx="4" className={boxClass} />
          <text x="48" y="168" fontSize="9.5" fontWeight="700" fill="var(--ot-text-primary)">
            Dejour 3.0: Norma &lt; 157° · Dysplazie ≥ 157°
          </text>
        </svg>
      );

    case 'lti':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma laterální trochleární inklinace (LTI)"
        >
          <path
            d="M 48 98 C 44 62, 72 44, 102 52 C 118 56, 128 66, 140 66 C 154 66, 170 46, 200 42 C 224 40, 238 66, 234 104 C 230 134, 206 144, 182 136 C 166 130, 152 122, 140 122 C 126 122, 114 132, 96 138 C 72 144, 52 126, 48 98 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 140 66 C 154 66, 170 46, 200 42"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line x1="48" y1="138" x2="238" y2="138" stroke="var(--ot-accent-teal)" strokeWidth="2" />
          <text x="52" y="150" fontSize="9.5" fontWeight="700" fill="var(--ot-accent-teal)">
            PCL (zadní bikondylární linie)
          </text>

          <line x1="120" y1="74" x2="228" y2="31" stroke="var(--ot-accent-blue)" strokeWidth="2" />
          <line
            x1="120"
            y1="74"
            x2="228"
            y2="74"
            stroke="var(--ot-accent-teal)"
            strokeWidth="1.4"
            strokeDasharray="4 2"
          />
          <path
            d="M 176 74 A 56 56 0 0 0 172 54"
            fill="none"
            stroke="var(--ot-accent-blue)"
            strokeWidth="2"
          />
          <text x="182" y="67" fontSize="10.5" fontWeight="700" fill="var(--ot-accent-blue)">
            LTI (°)
          </text>

          <text x="12" y="18" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            MPR axiální MRI – sklon laterální facety
          </text>
          <rect x="36" y="156" width="208" height="22" rx="4" className={boxClass} />
          <text x="48" y="171" fontSize="9.5" fontWeight="700" fill="var(--ot-text-primary)">
            Dejour 3.0: Norma ≥ 14° · Dysplazie &lt; 14°
          </text>
        </svg>
      );

    case 'central_bump':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma centrálního trochleárního bumpu na sagitální MRI"
        >
          <path
            d="M 118 16 L 166 16 L 170 86 C 174 116, 152 138, 126 136 C 106 134, 92 118, 92 98 C 92 84, 86 78, 92 66 C 98 54, 114 48, 118 16 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 92 66 C 85 78, 90 92, 92 104 C 95 120, 108 133, 126 136"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <line
            x1="118"
            y1="14"
            x2="106"
            y2="148"
            stroke="var(--ot-accent-teal)"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <text x="142" y="34" fontSize="9.5" fontWeight="600" fill="var(--ot-accent-teal)">
            Přední kortikalis
          </text>
          <text x="142" y="45" fontSize="9.5" fontWeight="600" fill="var(--ot-accent-teal)">
            diafýzy femuru
          </text>
          <line
            x1="140"
            y1="36"
            x2="118"
            y2="36"
            stroke="var(--ot-accent-teal)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          <circle cx="88" cy="79" r="3.2" className="fill-red-600 dark:fill-red-400" />
          <line
            x1="88"
            y1="79"
            x2="112"
            y2="79"
            className="stroke-red-600 dark:stroke-red-400"
            strokeWidth="2.4"
          />

          <text x="10" y="18" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            Střední MPR sagitální MRI (osa sulku)
          </text>
          <text x="14" y="75" fontSize="10" fontWeight="700" className="fill-red-600 dark:fill-red-400">
            Central bump
          </text>
          <text x="14" y="87" fontSize="9.5" className="fill-red-600 dark:fill-red-400">
            (kolmá vzdál., mm)
          </text>
          <line x1="76" y1="79" x2="86" y2="79" className="stroke-red-600 dark:stroke-red-400" strokeWidth="1" />

          <rect x="34" y="152" width="212" height="24" rx="4" className={boxClass} />
          <text x="44" y="168" fontSize="9.5" fontWeight="700" fill="var(--ot-text-primary)">
            Dejour 3.0: &lt; 5 mm (typ 0–2) · ≥ 5 mm (typ 3)
          </text>
        </svg>
      );

    case 'spe':
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full h-auto rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]"
          role="img"
          aria-label="Anatomické schéma Sagittal Patellofemoral Engagement (SPE = TL / PL)"
        >
          <path
            d="M 122 18 L 172 18 L 176 92 C 178 124, 156 142, 130 140 C 110 138, 102 118, 106 94 L 116 64 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 111 77 C 103 98, 106 126, 126 138"
            fill="none"
            stroke="var(--ot-accent-teal)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M 60 36 C 72 30, 84 36, 86 52 C 88 72, 82 96, 68 102 C 54 98, 50 70, 60 36 Z"
            className={boneFillClass}
            strokeWidth="1.5"
          />
          <path
            d="M 84 46 C 88 64, 84 82, 76 96"
            fill="none"
            stroke="var(--ot-accent-blue)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          <line
            x1="36"
            y1="46"
            x2="132"
            y2="46"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <line
            x1="36"
            y1="77"
            x2="132"
            y2="77"
            stroke="var(--ot-accent-teal)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
          />
          <line
            x1="36"
            y1="96"
            x2="132"
            y2="96"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="1"
            strokeDasharray="3 2"
          />

          <line x1="38" y1="46" x2="38" y2="96" stroke="var(--ot-accent-blue)" strokeWidth="2.5" />
          <circle cx="38" cy="46" r="2.2" fill="var(--ot-accent-blue)" />
          <circle cx="38" cy="96" r="2.2" fill="var(--ot-accent-blue)" />
          <text x="14" y="73" fontSize="10" fontWeight="700" fill="var(--ot-accent-blue)">
            PL
          </text>

          <line x1="128" y1="77" x2="128" y2="96" stroke="var(--ot-accent-teal)" strokeWidth="2.5" />
          <circle cx="128" cy="77" r="2.2" fill="var(--ot-accent-teal)" />
          <circle cx="128" cy="96" r="2.2" fill="var(--ot-accent-teal)" />
          <text x="134" y="90" fontSize="10" fontWeight="700" fill="var(--ot-accent-teal)">
            TL (překryv)
          </text>

          <text x="10" y="18" fontSize="10" fontWeight="700" fill="var(--ot-text-primary)">
            Sagitální MRI v extenzi (2 řezy: patela + trochlea)
          </text>

          <rect x="26" y="148" width="228" height="28" rx="4" className={boxClass} />
          <text x="36" y="162" fontSize="10" fontWeight="700" fill="var(--ot-accent-blue)">
            SPE = TL / PL
          </text>
          <text x="114" y="162" fontSize="9.5" fill="var(--ot-text-primary)">
            Norma ≥ 0,45 · Nedostatečný &lt; 0,45
          </text>
          <text x="36" y="172" fontSize="8.5" fill="var(--ot-text-muted)">
            PL = délka chrupavky pately · TL = překryv trochleární chrupavkou
          </text>
        </svg>
      );
  }
};
