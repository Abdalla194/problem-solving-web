type MouseMascotProps = {
  className?: string;
};

export function MouseMascot({ className = "" }: MouseMascotProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 260 250"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="149" cy="213" fill="#EDE4D9" rx="86" ry="13" />
      <path
        d="M75 186c-25-3-39 1-48 12-9 10-5 23 7 25 15 3 21-12 40-10"
        stroke="#8A5438"
        strokeLinecap="round"
        strokeWidth="7"
      />
      <ellipse cx="132" cy="177" fill="#A96843" rx="57" ry="48" />
      <ellipse cx="126" cy="183" fill="#D99A70" rx="39" ry="35" />
      <path
        d="M178 187c13 3 24 11 30 21l-14 3-10-10-13 9-9-5 16-18Z"
        fill="#A96843"
      />
      <ellipse cx="82" cy="82" fill="#A96843" rx="34" ry="39" transform="rotate(-17 82 82)" />
      <ellipse cx="83" cy="82" fill="#F2B7A7" rx="20" ry="24" transform="rotate(-17 83 82)" />
      <ellipse cx="173" cy="72" fill="#A96843" rx="37" ry="41" transform="rotate(18 173 72)" />
      <ellipse cx="174" cy="73" fill="#F2B7A7" rx="22" ry="26" transform="rotate(18 174 73)" />
      <path
        d="M76 122c0-38 25-64 61-64s63 26 63 64c0 34-28 59-63 59s-61-25-61-59Z"
        fill="#B8754C"
      />
      <ellipse cx="137" cy="137" fill="#E5AD86" rx="46" ry="38" />
      <ellipse cx="115" cy="112" fill="#FFF9F2" rx="12" ry="17" />
      <ellipse cx="158" cy="112" fill="#FFF9F2" rx="12" ry="17" />
      <ellipse cx="117" cy="115" fill="#292524" rx="5.5" ry="8" />
      <ellipse cx="156" cy="115" fill="#292524" rx="5.5" ry="8" />
      <circle cx="119" cy="112" r="2" fill="white" />
      <circle cx="158" cy="112" r="2" fill="white" />
      <ellipse cx="137" cy="132" fill="#743F35" rx="8" ry="6" />
      <path d="M137 137c0 9-8 13-16 8m16-8c0 9 8 13 16 8" stroke="#743F35" strokeLinecap="round" strokeWidth="3" />
      <path d="m93 135-29-5m30 12-31 6m117-13 28-6m-28 13 30 6" stroke="#8A5438" strokeLinecap="round" strokeWidth="2" />
      <ellipse cx="101" cy="139" fill="#EE9C8B" opacity=".8" rx="8" ry="5" />
      <ellipse cx="174" cy="139" fill="#EE9C8B" opacity=".8" rx="8" ry="5" />
      <rect x="177" y="173" width="62" height="42" rx="5" fill="#7665A5" />
      <rect x="182" y="178" width="52" height="31" rx="3" fill="#E9E3FF" />
      <path d="m190 190 6 5-6 5m12 0h13" stroke="#7665A5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="m171 216 75-1 8 7h-92l9-6Z" fill="#544A72" />
      <path d="m191 169 4-24" stroke="#C47B4B" strokeLinecap="round" strokeWidth="5" />
      <path d="m190 146 5-13 4 14-9-1Z" fill="#FF8A65" />
      <path d="m193 137 2-7 2 7" fill="#292524" />
    </svg>
  );
}
