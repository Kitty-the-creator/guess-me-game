import { AVATAR_OPTIONS } from '../data/avatars.tsx';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 36,
  md: 48,
  lg: 64,
  xl: 88,
};

export function AvatarBadge({ avatarId, size = 'md', className = '' }: AvatarBadgeProps) {
  const avatar = AVATAR_OPTIONS.find((item) => item.id === avatarId) || AVATAR_OPTIONS[0];
  const px = SIZE_MAP[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden shrink-0 select-none ${className}`}
      style={{
        width: px,
        height: px,
        backgroundColor: avatar.bg,
        border: '1px solid rgba(31, 23, 51, 0.08)',
      }}
      aria-label={`${avatar.label} avatar`}
    >
      <svg viewBox="0 0 80 80" width={px} height={px} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Soft backdrop circle */}
        <circle cx="40" cy="40" r="34" fill={avatar.bg} />

        {/* Shoulders */}
        <path
          d="M17 76C17 62 27 55 40 55C53 55 63 62 63 76"
          fill={avatar.accent}
          opacity="0.92"
        />

        {/* Hair back */}
        <circle cx="40" cy="36" r="19" fill={avatar.hair} />

        {/* Cat ears accessory */}
        {avatar.accessory === 'cat-ears' && (
          <>
            <path d="M22 28L25 13L35 22Z" fill={avatar.accent} />
            <path d="M58 28L55 13L45 22Z" fill={avatar.accent} />
          </>
        )}

        {/* Face */}
        <circle cx="40" cy="38" r="15" fill={avatar.skin} />

        {/* Cheeks */}
        <circle cx="30" cy="42" r="2.4" fill="#F472B6" opacity="0.45" />
        <circle cx="50" cy="42" r="2.4" fill="#F472B6" opacity="0.45" />

        {/* Bangs / Front hair */}
        <path
          d="M24 35C25 25 32 21 40 21C48 21 55 25 56 35C51 30 46 29 40 31C34 29 29 30 24 35Z"
          fill={avatar.hair}
        />

        {/* Eyes */}
        {avatar.expression === 'wink' ? (
          <>
            <circle cx="34" cy="38" r="1.9" fill="#1F1733" />
            <path d="M43 38C44.5 36.5 47 36.5 48.5 38" stroke="#1F1733" strokeWidth="2.1" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="34" cy="38" r="1.9" fill="#1F1733" />
            <circle cx="46" cy="38" r="1.9" fill="#1F1733" />
          </>
        )}

        {/* Mouth */}
        {avatar.expression === 'grin' && (
          <path d="M35 44C37 47.5 43 47.5 45 44Z" fill="#1F1733" />
        )}
        {(avatar.expression === 'smile' || avatar.expression === 'wink') && (
          <path d="M35.5 44C37.5 46.5 42.5 46.5 44.5 44" stroke="#1F1733" strokeWidth="2" strokeLinecap="round" />
        )}
        {avatar.expression === 'calm' && (
          <path d="M37 45H43" stroke="#1F1733" strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Glasses */}
        {avatar.accessory === 'glasses' && (
          <g stroke="#1F1733" strokeWidth="1.8">
            <circle cx="34" cy="38" r="4.8" fill="rgba(255,255,255,0.28)" />
            <circle cx="46" cy="38" r="4.8" fill="rgba(255,255,255,0.28)" />
            <line x1="38.8" y1="38" x2="41.2" y2="38" />
          </g>
        )}

        {/* Headphones */}
        {avatar.accessory === 'headphones' && (
          <>
            <path d="M22 38C22 25 30 18 40 18C50 18 58 25 58 38" stroke="#1F1733" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="19" y="33" width="5" height="11" rx="2.5" fill={avatar.accent} />
            <rect x="56" y="33" width="5" height="11" rx="2.5" fill={avatar.accent} />
          </>
        )}

        {/* Beret */}
        {avatar.accessory === 'beret' && (
          <>
            <ellipse cx="41" cy="21" rx="15" ry="6.5" transform="rotate(-10 41 21)" fill={avatar.accent} />
            <path d="M41 14L43 11" stroke={avatar.accent} strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {/* Cap */}
        {avatar.accessory === 'cap' && (
          <>
            <path d="M25 27C26 19 32 16 40 16C48 16 54 19 55 27H25Z" fill={avatar.accent} />
            <path d="M24 27H59" stroke="#1F1733" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {/* Star clip */}
        {avatar.accessory === 'star' && (
          <path
            d="M52 21L53.5 24.2L57 24.6L54.4 27L55.1 30.4L52 28.7L48.9 30.4L49.6 27L47 24.6L50.5 24.2L52 21Z"
            fill="#FBBF24"
            stroke="#1F1733"
            strokeWidth="1"
          />
        )}

        {/* Bow */}
        {avatar.accessory === 'bow' && (
          <g transform="translate(49, 20)">
            <circle cx="4" cy="4" r="2" fill={avatar.accent} />
            <path d="M0 1L4 4L0 7Z" fill={avatar.accent} />
            <path d="M8 1L4 4L8 7Z" fill={avatar.accent} />
          </g>
        )}

        {/* Leaf */}
        {avatar.accessory === 'leaf' && (
          <path
            d="M40 20C40 14 46 11 50 13C49 18 44 21 40 20Z"
            fill={avatar.accent}
          />
        )}
      </svg>
    </div>
  );
}
