import './PassportEntryCard.css'
import { PassportBookCover } from './PassportBookCover'

interface PassportEntryCardProps {
  readonly onClick: () => void
}

export function PassportEntryCard({ onClick }: PassportEntryCardProps) {
  return (
    <button
      className="passport-entry-card"
      type="button"
      onClick={onClick}
      aria-label="Pasaporte financiero. Sellos, misiones y conexiones internacionales. Explorar pasaporte."
    >
      <span className="passport-entry-card__copy">
        <strong className="passport-entry-card__title">Pasaporte financiero</strong>
        <span className="passport-entry-card__description">
          Sellos, misiones y conexiones internacionales.
        </span>
        <span className="passport-entry-card__action">
          Explorar pasaporte <span aria-hidden="true">→</span>
        </span>
      </span>

      <span className="passport-entry-card__artwork" aria-hidden="true">
        <svg
          className="passport-entry-card__art"
          viewBox="0 0 240 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="entry-globe-fill" cx="0" cy="0" r="1" gradientTransform="translate(139 57) rotate(58) scale(72)">
              <stop stopColor="#79CFC0" stopOpacity=".72" />
              <stop offset=".58" stopColor="#34747A" stopOpacity=".82" />
              <stop offset="1" stopColor="#163D48" />
            </radialGradient>
            <clipPath id="entry-globe-clip">
              <circle cx="153" cy="78" r="43" />
            </clipPath>
            <filter id="entry-book-shadow" x="22" y="46" width="118" height="132" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="7" />
            </filter>
          </defs>

          <ellipse cx="92" cy="154" rx="43" ry="9" fill="#061F25" fillOpacity=".42" filter="url(#entry-book-shadow)" />

          <g className="passport-entry-card__globe">
            <circle cx="153" cy="78" r="49" fill="#74D7C8" fillOpacity=".07" />
            <circle cx="153" cy="78" r="45" stroke="#A8E7D7" strokeOpacity=".3" />
            <circle cx="153" cy="78" r="43" fill="url(#entry-globe-fill)" />
            <g clipPath="url(#entry-globe-clip)">
              <path d="M128 48 136 43 143 46 146 53 141 58 138 66 132 66 128 60 123 58 125 52ZM151 59 159 56 166 59 172 57 180 62 185 70 181 76 176 77 174 84 168 86 165 94 160 99 155 96 153 89 148 85 146 78 140 74 142 68 148 66ZM174 101 181 99 185 103 183 110 178 113 174 109ZM120 83 126 80 132 83 134 88 129 92 124 90Z" fill="#D6C18A" fillOpacity=".86" />
              <path d="M111 78H196M153 35C166 48 171 64 171 78S166 108 153 121M153 35C140 48 135 64 135 78S140 108 153 121" stroke="#C9E9D8" strokeOpacity=".27" strokeWidth="1" />
              <path d="M117 58C139 69 167 69 189 58M117 98C139 87 167 87 189 98" stroke="#C9E9D8" strokeOpacity=".21" strokeWidth="1" />
              <circle cx="153" cy="78" r="42.5" stroke="#C9E9D8" strokeOpacity=".35" />
            </g>
            <circle cx="153" cy="78" r="43" stroke="#E7D49A" strokeOpacity=".55" />
          </g>

          <ellipse className="passport-entry-card__orbit" cx="145" cy="81" rx="73" ry="26" transform="rotate(-22 145 81)" stroke="#F16E50" strokeWidth="2" />
          <ellipse cx="145" cy="81" rx="66" ry="20" transform="rotate(20 145 81)" stroke="#E2C77F" strokeOpacity=".48" strokeDasharray="2 7" />
          <g className="passport-entry-card__plane">
            <path d="m209 54 13-7-5 10 5 5-2 2-7-3-5 5-2-1 2-7-3-2 4-2Z" fill="#FFF2D0" stroke="#E45B38" strokeWidth="1.2" strokeLinejoin="round" />
          </g>

          <path className="passport-entry-card__spark" d="m111 39 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#F4D887" />
          <path className="passport-entry-card__spark passport-entry-card__spark--small" d="m202 112 1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5 1.5-3.5Z" fill="#FFEAB5" />
          <circle className="passport-entry-card__spark-dot" cx="116" cy="126" r="1.6" fill="#F3D889" />
          <circle className="passport-entry-card__spark-dot passport-entry-card__spark-dot--two" cx="196" cy="39" r="1.4" fill="#F3D889" />
        </svg>
        <PassportBookCover className="passport-entry-card__book" />
      </span>
    </button>
  )
}
