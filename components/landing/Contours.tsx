import { useId } from "react";
// Topographic contour lines (vedh-custom-ui). The dashed trail hints at "the way back".
export function Contours() {
  const id = useId();
  return (
    <svg
      className="absolute inset-0 -z-10 h-full w-full pointer-events-none"
      viewBox="0 0 1440 920"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <g id={id}>
          {Array.from({ length: 20 }, (_, i) => (
            <path
              key={i}
              transform={"scale(" + (1 + i * 0.14) + ")"}
              vectorEffect="non-scaling-stroke"
              d="M-136 -23C-88 -52 -91 -125 -39 -120S18 -75 56 -58S160 -41 164 23S106 68 67 93S25 189 -45 153S-46 84 -106 65S-177 2 -136 -23Z"
            />
          ))}
        </g>
      </defs>
      <g stroke="#c9b8d6" strokeOpacity=".12" strokeWidth="1.1">
        <use href={"#" + id} transform="translate(1325 110) rotate(45)" />
        <use href={"#" + id} transform="translate(35 974) rotate(-24)" />
        <use href={"#" + id} transform="translate(192 -423) rotate(11)" />
      </g>
      <path
        d="M1610 797C1301 1026 1316 775 1045 780S674 674 756 525Q789 469 870 464"
        stroke="#efe5d3"
        strokeDasharray="7 12"
        strokeLinecap="round"
        strokeOpacity=".54"
        strokeWidth="2.5"
      />
    </svg>
  );
}
