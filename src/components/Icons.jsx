export function PawSvg({ className, width, height, fill = 'currentColor' }) {
  return (
    <svg className={className} width={width} height={height} viewBox="0 0 24 24" fill={fill}>
      <ellipse cx="8" cy="7" rx="2.2" ry="2.8" />
      <ellipse cx="16" cy="7" rx="2.2" ry="2.8" />
      <ellipse cx="4.4" cy="12" rx="1.9" ry="2.4" />
      <ellipse cx="19.6" cy="12" rx="1.9" ry="2.4" />
      <path d="M12 11c3.2 0 5.4 2.2 5.4 4.7 0 2-1.6 3.3-3.4 3.3-1 0-1.4-.4-2-.4s-1 .4-2 .4c-1.8 0-3.4-1.3-3.4-3.3C6.6 13.2 8.8 11 12 11Z" />
    </svg>
  );
}

export function SearchIcon({ width = 17, height = 17, stroke = '#8C777D', strokeWidth = 1.9 }) {
  return (
    <svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={strokeWidth}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function CartIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M4 5h2l2.2 10.5h9.6L20 8H7" />
      <circle cx="10" cy="19" r="1.4" />
      <circle cx="17" cy="19" r="1.4" />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M18 15v-4a6 6 0 1 0-12 0v4l-2 3h16l-2-3Z" />
      <path d="M10.5 21h3" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="10" width="16" height="10" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c1.4-3.6 4-5.2 7-5.2s5.6 1.6 7 5.2" />
    </svg>
  );
}

export function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L16 12l4 1.5V17a2 2 0 0 1-2.2 2A16 16 0 0 1 4 5.2 2 2 0 0 1 6 3Z" />
    </svg>
  );
}
