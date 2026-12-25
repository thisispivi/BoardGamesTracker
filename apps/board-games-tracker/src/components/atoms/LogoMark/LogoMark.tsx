import type { ReactNode, SVGProps } from "react";

/**
 * The isometric B, G and T die, colored so its tile stands out on the green surfaces of either theme.
 *
 * @param props - Standard SVG attributes.
 * @returns The rendered mark.
 */
export function LogoMark(props: SVGProps<SVGSVGElement>): ReactNode {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" {...props}>
      <rect fill="var(--logo-tile)" height="64" rx="16" width="64" />
      <g transform="translate(3.2 3.2) scale(.9)">
        <path
          d="M1.25 0H17q5 0 5 5v2q0 3.5-3.5 5 5.5.5 5.5 5v2q0 5-5 5H1.25Q0 24 0 22.75V1.25Q0 0 1.25 0ZM5 5v4.5h9.75Q17 9.5 17 7.25T14.75 5ZM5 14.5V19h11.75Q19 19 19 16.75t-2.25-2.25Z"
          fill="var(--logo-letters)"
          fillRule="evenodd"
          transform="matrix(.8660254 .5 0 1 9.9163522 20.75)"
        />
        <path
          d="M22.75 0H5Q0 0 0 5v14q0 5 5 5h14q5 0 5-5v-6.75Q24 11 22.75 11h-9.5Q12 11 12 12.25v2.5Q12 16 13.25 16H19v1.75Q19 19 17.75 19H6.25Q5 19 5 17.75V6.25Q5 5 6.25 5h16.5Q24 5 24 3.75v-2.5Q24 0 22.75 0Z"
          fill="var(--logo-letters)"
          transform="matrix(.8660254 -.5 0 1 33.2990381 32.75)"
        />
        <path
          d="M1.25 0h21.5Q24 0 24 1.25v2.5Q24 5 22.75 5H14.5v17.75Q14.5 24 13.25 24h-2.5Q9.5 24 9.5 22.75V5H1.25Q0 5 0 3.75v-2.5Q0 0 1.25 0Z"
          fill="var(--logo-top)"
          transform="matrix(.8660254 -.5 .8660254 .5 11.2153903 18.5)"
        />
      </g>
    </svg>
  );
}
