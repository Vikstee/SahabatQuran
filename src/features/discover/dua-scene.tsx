'use client';
import { useId } from 'react';
import type { DuaTheme } from './dua-themes';

function Person({
  x = 160,
  y = 72,
  scale = 1,
  gesture = 'pray',
}: {
  x?: number;
  y?: number;
  scale?: number;
  gesture?: 'pray' | 'read' | 'eat' | 'wash';
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="m-20 81-14 35h33l5-18 7 18h31L20 81Z" fill="#58776a" />
      <path
        className="dua-person-breathe"
        d="M-18 25q18-13 36 0l15 57q-32 20-65 0Z"
        fill="#80a994"
      />
      <path d="M-5 18v12q6 5 12 0V18" fill="#dbac85" />
      <g className="dua-person-head">
        <ellipse cy="0" rx="19" ry="23" fill="#ebc399" />
        <path d="M-18-7q-7-22 18-24 24 2 18 24-18-10-36 0Z" fill="#fff5de" />
        <path d="M-18-7q18-7 36 0" fill="none" stroke="#adbbab" />
        <g className="dua-person-blink" fill="#3c5349" stroke="none">
          <ellipse cx="-7" cy="0" rx="1.6" ry="2" />
          <ellipse cx="7" cy="0" rx="1.6" ry="2" />
        </g>
        <path d="M-5 11q5 4 10 0" fill="none" stroke="#a2785c" />
      </g>
      {gesture === 'pray' ? (
        <g className="dua-praying-arms">
          <path
            d="M-19 32q-20 19-15 29l25-21m28-8q20 19 15 29L9 40"
            fill="none"
            stroke="#80a994"
            strokeWidth="13"
          />
          <path
            d="m-10 40 1-14q4-7 6 0v12m13 2-1-14q-4-7-6 0v12"
            fill="#ebc399"
            stroke="#b48c6e"
            strokeWidth="2"
          />
        </g>
      ) : gesture === 'eat' ? (
        <g className="dua-eating-arm">
          <path d="m19 35 20 18-20-42" fill="none" stroke="#80a994" strokeWidth="12" />
          <path d="m19 13 14-5" stroke="#ebc399" strokeWidth="8" />
          <path d="M30 8 9 5" stroke="#b8c1ae" strokeWidth="3" />
          <ellipse cx="7" cy="4" rx="5" ry="3" fill="#f7edd4" />
        </g>
      ) : gesture === 'wash' ? (
        <g className="dua-washing-arms">
          <path
            d="m18 35 35 3 18 8m-86-8 41 13 43-4"
            stroke="#80a994"
            strokeWidth="12"
            fill="none"
          />
          <path d="m65 46 18 1m-21 3 16 1" stroke="#ebc399" strokeWidth="8" />
        </g>
      ) : (
        <g className="dua-reading-arm">
          <path
            d="m-20 34-10 31 29 3m21-34 10 31-26 3"
            stroke="#80a994"
            strokeWidth="12"
            fill="none"
          />
          <path d="m-2 68 9-1" stroke="#ebc399" strokeWidth="8" />
        </g>
      )}
    </g>
  );
}

export default function DuaScene({
  theme,
  title,
  animated = false,
  decorative = false,
}: {
  theme: DuaTheme;
  title: string;
  animated?: boolean;
  decorative?: boolean;
}) {
  const id = useId();
  const night = ['sleep', 'night', 'moon'].includes(theme);
  const sky = night
    ? '#203f50'
    : ['rain', 'wind'].includes(theme)
      ? '#d8e7e6'
      : ['food', 'milk', 'fasting', 'wealth'].includes(theme)
        ? '#f5ecdb'
        : '#eaf1e9';
  const book = (
    <g>
      <path d="M92 117q33-15 68 0 35-15 68 0v59q-34-14-68 0-34-14-68 0Z" fill="#fdf7e8" />
      <path
        d="M160 118v57M103 132q22-8 44-1M103 143q22-8 44-1M173 131q21-8 43 0M173 143q21-8 43 0"
        fill="none"
        stroke="#b9b899"
      />
      <path d="m89 176 71 11 71-11v-7l-71 10-71-10Z" fill="#40766a" />
    </g>
  );
  const plant = (
    <g>
      <path d="M160 161v-40" stroke="#587b4f" />
      <path d="M160 143q-31-1-30-23 26 0 30 23M161 133q-1-24 26-29 3 27-26 29" fill="#77a477" />
      <path d="m139 158 5 30h34l5-30Z" fill="#c38b66" />
      <path d="M139 159h44" stroke="#f3d4a6" />
    </g>
  );
  return (
    <svg
      className={`dua-art dua-art-${theme}`}
      data-theme={theme}
      data-animated={animated}
      viewBox="0 0 320 220"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Ilustrasi ${title}`}
    >
      <defs>
        <linearGradient id={`${id}-paper`} x2="0" y2="1">
          <stop stopColor="#fffdf2" />
          <stop offset="1" stopColor="#e7dbc1" />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill={sky} />
      {night ? (
        <g fill="#f2d9a0">
          <path className="dua-float" d="M247 25a28 28 0 1 0 35 36 30 30 0 0 1-35-36Z" />
          <g className="dua-twinkle">
            <path d="m55 30 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM186 33l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
            <circle cx="115" cy="57" r="2" />
            <circle cx="297" cy="85" r="2" />
          </g>
        </g>
      ) : (
        <g className="dua-cloud" fill="#fff" opacity=".8">
          <path d="M30 52q-8-13 7-18 6-21 24-11 11-4 16 11 15 0 12 18ZM235 40q-6-12 8-16 9-16 23-4 14-4 18 12 13 0 13 8Z" />
        </g>
      )}
      <ellipse
        cx="160"
        cy="196"
        rx="108"
        ry="9"
        fill={night ? '#15313f' : '#d4dfd1'}
        opacity=".7"
      />
      <g stroke="#35564a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {['food', 'fasting'].includes(theme) && <Person y={71} scale={0.85} gesture="eat" />}
        {['learning', 'gathering'].includes(theme) && <Person y={72} scale={0.9} gesture="read" />}
        {theme === 'wash' && <Person x={81} y={76} scale={0.88} gesture="wash" />}
        {['forgiveness', 'heart', 'protection', 'night', 'mosque', 'moon'].includes(theme) && (
          <Person x={62} y={112} scale={0.66} />
        )}
        {theme === 'dhikr' && <Person x={76} y={83} scale={0.85} />}
        {['sleep', 'wake'].includes(theme) && (
          <>
            {theme === 'wake' && (
              <g className="dua-turn" stroke="#e6b35e" fill="#efc573">
                <circle cx="254" cy="68" r="22" />
                <path d="M254 32v8M254 96v8M218 68h8M282 68h8M230 44l6 6M273 87l6 6M230 92l6-6M273 49l6-6" />
              </g>
            )}
            <path d="M62 107h16v86H62ZM244 139h15v54h-15Z" fill="#ae7957" />
            <rect x="77" y="129" width="169" height="48" rx="12" fill="#f8f3df" />
            <rect x="82" y="115" width="53" height="26" rx="12" fill="#fffdf4" />
            {theme === 'sleep' ? (
              <g className="dua-sleep-head">
                <ellipse cx="110" cy="117" rx="17" ry="13" fill="#ebc399" />
                <path d="M95 113q-3-18 17-16 10 1 14 10-15 6-31 6Z" fill="#547164" />
                <path d="m107 119 5 2 4-3" fill="none" stroke="#855f4b" />
                <path
                  className="dua-sleep-breath"
                  d="M126 128q6-9 14 0"
                  stroke="#ebc399"
                  strokeWidth="8"
                  fill="none"
                />
              </g>
            ) : (
              <Person x={120} y={79} scale={0.65} />
            )}
            <path className="dua-breathe" d="M137 127h100q11 0 11 14v33H137Z" fill="#739c8b" />
            <path d="M153 139h78M153 152h78" stroke="#a6c0aa" />
            <rect x="32" y="152" width="24" height="30" rx="3" fill="#d7c59d" />
            <path d="M44 133v18m-12-18 5-17h14l5 17Z" fill="#f2ce7e" />
          </>
        )}
        {theme === 'wash' && (
          <>
            <path d="M73 155h174l-20 28H93Z" fill="#fffdf6" />
            <path d="M112 141v-62q0-19 20-19h36q20 0 20 18v15h-17V80h-42v61" fill="#97bbb0" />
            <path d="M169 94h22M105 141h31" />
            <g className="dua-drip" fill="#7bb3cb" stroke="#5b97ad">
              <path d="M178 105q-16 21 0 21t0-21ZM178 133q-13 18 0 18t0-18Z" />
            </g>
            <rect x="218" y="95" width="43" height="51" rx="6" fill="#e1bf8f" />
            <path d="M230 105v30M239 105v30" stroke="#f6dec0" />
          </>
        )}
        {theme === 'clothes' && (
          <>
            <path
              d="m123 67-34 14-24 40 33 17 10-18v68h104v-68l10 18 33-17-24-40-34-14q-4 25-37 25t-37-25Z"
              fill="#7ba797"
            />
            <path d="M137 65q1 12 23 12t23-12" fill="#f6edda" />
            <path d="M160 96v91M171 113h21v23h-21" fill="none" stroke="#d2e4d5" />
            <path
              className="dua-sway"
              d="m159 36 9 12-9 9-40 13h82l-41-13"
              fill="none"
              stroke="#ad8854"
            />
          </>
        )}
        {['rain', 'wind'].includes(theme) && (
          <>
            <path
              className="dua-cloud"
              d="M76 104q-18-27 13-38 13-34 48-19 19-22 42-1 32-9 40 20 37 0 34 38Z"
              fill="#9dbab8"
            />
            <g className="dua-rain" stroke="#5c9cb0" strokeWidth="5">
              <path d="m99 123-8 19m38-19-8 19m38-19-8 19m38-19-8 19m38-19-8 19" />
            </g>
            {theme === 'wind' ? (
              <>
                <path d="m168 94-21 32h18l-9 27 34-40h-20l14-19Z" fill="#efd185" stroke="#b29555" />
                <path
                  className="dua-cloud"
                  d="M35 157h54q20-2 14-15M210 165h57q15 0 11-12"
                  fill="none"
                  stroke="#6b9894"
                />
              </>
            ) : (
              <path
                className="dua-ripple"
                d="M91 176q68-13 137 0m-105 10q38-9 73 0"
                fill="none"
                stroke="#79a99d"
              />
            )}
          </>
        )}
        {['travel', 'home', 'market'].includes(theme) && (
          <>
            <path d="m21 151 50-47 35 33 35-58 55 69 29-29 68 41" fill="#bdd0b4" stroke="none" />
            {theme === 'travel' ? (
              <>
                <path d="M79 148h162l-18-43q-5-8-17-8h-77q-11 0-17 11Z" fill="#63978b" />
                <rect x="75" y="143" width="174" height="33" rx="11" fill="#e7be77" />
                <path d="m132 109-16 32h43v-32ZM174 109v32h46l-12-32Z" fill="#d9ebeb" />
                <circle cx="112" cy="177" r="16" fill="#45645b" />
                <circle cx="212" cy="177" r="16" fill="#45645b" />
                <circle cx="112" cy="177" r="7" fill="#d4dfd3" />
                <circle cx="212" cy="177" r="7" fill="#d4dfd3" />
                <path
                  className="dua-road"
                  d="M25 198h25m20 0h25m135 0h25m20 0h25"
                  stroke="#9da88e"
                />
              </>
            ) : (
              <>
                <path d="M95 114h132v74H95Z" fill="#f6e7c9" />
                <path d="m80 116 81-63 82 63Z" fill="#bc8466" />
                <rect x="145" y="139" width="35" height="49" rx="3" fill="#649487" />
                <rect x="108" y="136" width="23" height="24" rx="3" fill="#bed6d1" />
                <rect x="193" y="136" width="22" height="24" rx="3" fill="#bed6d1" />
                {theme === 'market' && (
                  <>
                    <path d="M87 114h149v25H87Z" fill="#f6d88d" />
                    <path
                      d="M96 114v25m28-25v25m29-25v25m29-25v25m29-25v25"
                      stroke="#b86f55"
                      strokeWidth="11"
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
        {['food', 'milk', 'fasting'].includes(theme) && (
          <>
            {theme === 'milk' ? (
              <>
                <path d="m120 69 9 112q31 16 62 0l9-112Z" fill="#fffdf0" />
                <ellipse cx="160" cy="69" rx="40" ry="10" fill="#e5f0e4" />
                <path d="m138 90 4 64" stroke="#e0d7bf" strokeWidth="6" />
                <path className="dua-float" d="M230 65q-13 22 0 22t0-22Z" fill="#c0d9dd" />
              </>
            ) : (
              <>
                <ellipse cx="157" cy="160" rx="82" ry="26" fill="#fef7e4" />
                <path d="M93 126q65 32 129 0-8 59-65 58-56 0-64-58Z" fill="#779f8c" />
                <ellipse cx="157" cy="125" rx="64" ry="20" fill="#f7edce" />
                <path
                  d="M112 120q9-28 25-20 15-25 28-2 21-9 31 23"
                  fill="#fefcf2"
                  stroke="#d6cda9"
                />
                <path
                  className="dua-steam"
                  d="M138 83q-10-10 0-20M166 80q-10-11 0-21"
                  fill="none"
                  stroke="#afbead"
                />
                <path d="M244 90v69M235 90v23h18V90" fill="none" stroke="#aa8d61" strokeWidth="4" />
                {theme === 'fasting' && (
                  <>
                    <path d="M52 100v62q16 9 32 0v-62Z" fill="#bed9d7" />
                    <ellipse cx="55" cy="181" rx="13" ry="7" fill="#9f6146" />
                    <ellipse cx="79" cy="183" rx="13" ry="7" fill="#9f6146" />
                  </>
                )}
              </>
            )}
          </>
        )}
        {['mosque', 'night', 'moon'].includes(theme) && (
          <>
            <rect x="76" y="111" width="154" height="79" rx="4" fill="#f3e7cc" />
            <path d="M102 111a51 48 0 0 1 102 0Z" fill="#79a89a" />
            <path d="M153 63V49m-5 0h10" stroke="#d4b66a" />
            <path d="M136 190v-41a17 21 0 0 1 34 0v41" fill="#406e64" />
            <path d="M217 115V62h17v128h-17Z" fill="#e6d7b9" />
            <path d="m209 63 17-31 18 31Z" fill="#85ad97" />
            <path d="M95 143v21m23-21v21m69-21v21" stroke="#9aab89" strokeWidth="8" />
            {theme === 'night' && (
              <path
                className="dua-twinkle"
                d="m58 70 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"
                fill="#f2d9a0"
                stroke="none"
              />
            )}
          </>
        )}
        {theme === 'learning' && (
          <>
            {book}
            <path d="m234 72-40 78-12 9 1-16 40-76Z" fill="#d7af63" />
            <path d="m194 150-11-7m12-65V47h33v31Z" fill="#93b5a1" />
            <path d="M210 47V33h-34v14" fill="none" />
          </>
        )}
        {['family', 'baby'].includes(theme) && (
          <>
            {theme === 'baby' ? (
              <>
                <path d="M86 118h149v63H86Z" fill="#e6c695" />
                <path d="M90 118q70-43 141 0" fill="#f9efda" />
                <path
                  d="M97 134v42m25-42v42m25-42v42m25-42v42m25-42v42m25-42v42"
                  stroke="#b78e64"
                />
                <path d="M92 181v12m135-12v12" />
                <g className="dua-sway">
                  <path d="M62 139V55h140" fill="none" />
                  <path d="M109 55v28m43-28v22m42-22v29" />
                  <path
                    d="m109 76 5 8 8 2-8 5-3 8-3-9-8-4 8-3Zm43-5 5 9 8 1-7 6-2 8-4-8-8-4 8-3Z"
                    fill="#e9bd63"
                  />
                </g>
              </>
            ) : (
              <>
                <path d="m84 110 74-57 78 57v79H84Z" fill="#f3e3c4" />
                <path d="m74 113 84-68 88 68" fill="none" stroke="#7d9e86" strokeWidth="10" />
                <path
                  className="dua-breathe"
                  d="M158 117c-29-32-51 11 0 41 51-30 29-73 0-41Z"
                  fill="#ca8b7c"
                />
                <path d="M111 169v20m95-20v20" stroke="#9ea974" />
              </>
            )}
          </>
        )}
        {theme === 'healing' && (
          <>
            <rect x="89" y="95" width="143" height="91" rx="15" fill="#fffaf0" />
            <path d="M134 95V78q26-13 52 0v17" fill="none" stroke="#82a891" strokeWidth="8" />
            <path
              d="M148 119h24v16h16v24h-16v16h-24v-16h-16v-24h16Z"
              fill="#79a891"
              stroke="none"
            />
            <path className="dua-sway" d="M63 162q-11-28 11-50 21 29-11 50m0 0v24" fill="#a7bf8c" />
          </>
        )}
        {theme === 'wealth' && (
          <>
            <rect x="91" y="113" width="132" height="72" rx="15" fill="#a87959" />
            <path d="M107 113v-15h111v42h-33v25h38" fill="#c29d69" />
            <path d="M193 142h40v25h-40Z" fill="#668f7a" />
            <circle cx="205" cy="154" r="3" fill="#e8d9b3" />
            <g className="dua-bob" fill="#edcb76" stroke="#ad8951">
              <ellipse cx="141" cy="91" rx="23" ry="7" />
              <path d="M118 73v17q23 14 46 0V73" />
              <ellipse cx="141" cy="73" rx="23" ry="7" />
            </g>
          </>
        )}
        {theme === 'dhikr' && (
          <>
            <path
              d="M112 66q81-31 101 39 17 67-62 77-80-4-63-67 7-31 24-49Z"
              fill="none"
              stroke="#bc9d5d"
              strokeWidth="3"
            />
            {Array.from({ length: 18 }, (_, i) => {
              const angle = (i * Math.PI * 2) / 18;
              return (
                <circle
                  key={i}
                  cx={153 + 58 * Math.cos(angle)}
                  cy={121 + 53 * Math.sin(angle)}
                  r="9"
                  fill={i % 3 === 0 ? '#d0b676' : '#6b9e88'}
                />
              );
            })}
            <g className="dua-sway">
              <path d="M198 160q15 13 9 27m-9-1 9-15 10 13-4 20h-13Z" fill="#c09b59" />
              <path d="m203 188 1 14m6-16-2 16" stroke="#ecd6a2" />
            </g>
          </>
        )}
        {theme === 'justice' && (
          <>
            <path d="M160 69v115m-45 7h90M100 90h120" stroke="#a28452" strokeWidth="7" />
            <circle cx="160" cy="67" r="9" fill="#e7c472" />
            <g className="dua-sway">
              <path d="m102 93-24 58h48Zm116 0-24 58h48Z" fill="none" />
              <path d="M76 151q25 34 51 0Zm117 0q25 34 51 0Z" fill="#87ac96" />
            </g>
          </>
        )}
        {theme === 'gathering' && (
          <>
            <path d="M73 154q87-40 174 0v20H73Z" fill="#cda675" />
            {book}
            <path d="m95 123 37 6m54 0 35-6" stroke="#d3b375" />
            <path
              className="dua-breathe"
              d="M148 82q-12-17 4-29 17-12 23 11 2 12-9 18"
              fill="#f0d08a"
            />
            <path d="M151 82h20v29h-20Z" fill="#6b9a86" />
          </>
        )}
        {theme === 'memorial' && (
          <>
            <path d="M130 182v-65a30 30 0 0 1 60 0v65Z" fill="#bbc7b7" />
            <path d="M143 134h34m-34 12h34" stroke="#8a9d8c" />
            <path d="M90 189q68-25 137 0" fill="#b6c79e" />
            <path
              className="dua-sway"
              d="M105 185v-31m0 11-15-7m15 14 15-8"
              fill="none"
              stroke="#7b9b6d"
            />
            <circle cx="105" cy="149" r="8" fill="#ebd2bc" />
          </>
        )}
        {['garden', 'heart', 'forgiveness', 'protection'].includes(theme) && (
          <>
            {theme === 'garden' ? (
              <>
                <path d="M139 114v75h24v-75" fill="#ac805c" />
                <g className="dua-sway" fill="#88ab79">
                  <circle cx="123" cy="98" r="34" />
                  <circle cx="168" cy="90" r="39" />
                  <circle cx="191" cy="119" r="30" />
                </g>
                <g fill="#d5a46b" stroke="none">
                  <circle cx="124" cy="91" r="7" />
                  <circle cx="176" cy="104" r="7" />
                  <circle cx="158" cy="68" r="7" />
                </g>
                <path d="m57 148 9-6 9 6m155-92 8-6 8 6" fill="none" stroke="#759b8c" />
              </>
            ) : theme === 'protection' ? (
              <>
                <path
                  d="M160 49q35 23 62 22v49q-1 45-62 72-61-27-62-72V71q27 1 62-22Z"
                  fill="#c5d9c0"
                />
                <path
                  d="M160 66q24 15 45 18v36q-4 33-45 55-41-22-45-55V84q21-3 45-18Z"
                  fill="#f1ead1"
                />
                {plant}
              </>
            ) : theme === 'heart' ? (
              <>
                <path
                  className="dua-breathe"
                  d="M160 97c-48-55-88 17 0 78 88-61 48-133 0-78Z"
                  fill="#cb9180"
                />
                <path
                  d="M113 155q-22 7-21 23 18 17 55 17h48q27-1 39-20-4-11-18-8l-31 10h-45"
                  fill="#e8cba0"
                />
                <path d="M95 177q17-21 39-24l27 6" fill="none" />
              </>
            ) : (
              <>
                <path
                  d="M103 164q-19-1-29 12l17 17h46q28-6 30-28-7-16-23-7l-17 10-18-9M217 164q19-1 29 12l-17 17h-46q-28-6-30-28 7-16 23-7l17 10 18-9"
                  fill="#e8cba0"
                />
                <g className="dua-float">
                  <path
                    d="M158 132V83m0 24q-30-1-28-23 25 0 28 23m0-12q3-25 27-27 0 23-27 27"
                    fill="#7fa587"
                  />
                </g>
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}
