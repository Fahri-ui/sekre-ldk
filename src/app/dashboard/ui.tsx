const paths = {
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  users: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  download: "M12 3v12m-5-5l5 5 5-5M4 21h16",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  power: "M12 3v9M7 6a8 8 0 1010 0",
  check: "M5 13l4 4L19 7",
  logout: "M10 4H4v16h6M15 8l4 4-4 4M19 12H9",
  trash: "M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}