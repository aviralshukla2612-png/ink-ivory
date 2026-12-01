'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface CardLanguageOption {
  code: string;
  label: string;
  firstPlaceholder: string;
  secondPlaceholder: string;
  defaultJoiner: string;
  joiners: string[];
}

export const CARD_LANGUAGES: CardLanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    firstPlaceholder: 'e.g. Radha',
    secondPlaceholder: 'e.g. Arjun',
    defaultJoiner: '&',
    joiners: ['&', 'and', 'weds'],
  },
  {
    code: 'hi',
    label: 'हिन्दी',
    firstPlaceholder: 'e.g. राधा',
    secondPlaceholder: 'e.g. अर्जुन',
    defaultJoiner: 'संग',
    joiners: ['संग', 'और', '&'],
  },
  {
    code: 'mr',
    label: 'मराठी',
    firstPlaceholder: 'e.g. राधा',
    secondPlaceholder: 'e.g. अर्जुन',
    defaultJoiner: 'आणि',
    joiners: ['आणि', 'संगे', '&'],
  },
  {
    code: 'gu',
    label: 'ગુજરાતી',
    firstPlaceholder: 'e.g. રાધા',
    secondPlaceholder: 'e.g. અર્જુન',
    defaultJoiner: 'અને',
    joiners: ['અને', '&', 'સંગ'],
  },
  {
    code: 'bn',
    label: 'বাংলা',
    firstPlaceholder: 'e.g. রাধা',
    secondPlaceholder: 'e.g. অর্জুন',
    defaultJoiner: 'ও',
    joiners: ['ও', 'এবং', '&'],
  },
  {
    code: 'ta',
    label: 'தமிழ்',
    firstPlaceholder: 'e.g. ராதா',
    secondPlaceholder: 'e.g. அர்ஜுன்',
    defaultJoiner: '&',
    joiners: ['&', 'மற்றும்', 'weds'],
  },
];

export function FloralStepBadge({
  stepNumber,
  isOpen,
}: {
  stepNumber: number;
  isOpen: boolean;
}) {
  const petalAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
      <svg
        viewBox="0 0 48 48"
        className="w-full h-full"
        aria-hidden="true"
      >
        <g transform="translate(24 24)">
          {petalAngles.map((deg) => (
            <ellipse
              key={deg}
              cx={0}
              cy={-15.5}
              rx={5.2}
              ry={6.4}
              transform={`rotate(${deg})`}
              fill={isOpen ? '#F3E3C2' : '#F8F1E3'}
              stroke={isOpen ? '#A77B35' : '#CDB891'}
              strokeWidth={1.15}
            />
          ))}
          <circle
            cx={0}
            cy={0}
            r={11.5}
            fill={isOpen ? '#A77B35' : '#FFFDF9'}
            stroke={isOpen ? '#8F6E3B' : '#C9B288'}
            strokeWidth={1.3}
          />
          <circle
            cx={0}
            cy={0}
            r={9}
            fill="none"
            stroke={isOpen ? 'rgba(255,253,249,0.45)' : 'rgba(167,123,53,0.22)'}
            strokeWidth={0.8}
          />
        </g>
      </svg>
      <span
        className={`relative z-10 font-serif font-bold text-[13px] leading-none transition-colors ${
          isOpen ? 'text-[#FFFDF9]' : 'text-[#6D5229]'
        }`}
      >
        {stepNumber}
      </span>
    </div>
  );
}

export function LotusOrnament({ isOpen = false }: { isOpen?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 36"
      className={`w-9 h-5 shrink-0 transition-opacity duration-200 ${
        isOpen ? 'opacity-90' : 'opacity-55'
      }`}
      aria-hidden="true"
    >
      <g
        fill="none"
        stroke="#A77B35"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M32 6C28 13 28 21 32 27C36 21 36 13 32 6Z"
          fill="#F5EEDB"
          fillOpacity="0.85"
        />
        <path d="M32 27C25 22 22 14 23 8C27 11 30 18 32 27Z" />
        <path d="M32 27C39 22 42 14 41 8C37 11 34 18 32 27Z" />
        <path d="M32 27C22 25 15 19 13 13C19 14 26 19 32 27Z" />
        <path d="M32 27C42 25 49 19 51 13C45 14 38 19 32 27Z" />
        <path d="M10 29H24" strokeOpacity="0.45" />
        <path d="M40 29H54" strokeOpacity="0.45" />
        <circle cx="8" cy="29" r="0.9" fill="#A77B35" stroke="none" />
        <circle cx="56" cy="29" r="0.9" fill="#A77B35" stroke="none" />
      </g>
    </svg>
  );
}

export function LotusDivider() {
  const petals = [0, 60, 120, 180, 240, 300];
  return (
    <div className="flex items-center gap-3 px-4 sm:px-5 pt-0.5 pb-1">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#DFCEAF] to-[#DFCEAF]" />
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 shrink-0 text-[#A77B35]"
        aria-hidden="true"
      >
        <g transform="translate(12 12)">
          {petals.map((deg) => (
            <ellipse
              key={deg}
              cx={0}
              cy={-5.5}
              rx={2.1}
              ry={3.2}
              transform={`rotate(${deg})`}
              fill="#EEDCB9"
              stroke="#A77B35"
              strokeWidth={0.9}
            />
          ))}
          <circle cx={0} cy={0} r={2.2} fill="#8F6E3B" />
        </g>
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#DFCEAF] to-[#DFCEAF]" />
    </div>
  );
}

export interface AccordionStepProps {
  stepNumber: number;
  title: string;
  subtitle?: string;
  badge?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function AccordionStep({
  stepNumber,
  title,
  subtitle,
  badge,
  isOpen,
  onToggle,
  children,
}: AccordionStepProps) {
  return (
    <div
      className={`rounded-2xl transition-all duration-200 overflow-hidden ${
        isOpen
          ? 'bg-[#FFFDF9] border-[1.5px] border-[#A77B35] border-l-[3.5px] shadow-[0_10px_28px_rgba(143,110,59,0.12)]'
          : 'bg-[#FAF7F2] border border-[#E4D8BA] hover:border-[#C9B288] hover:bg-[#FFFDF9]'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2.5 text-left cursor-pointer group focus:outline-none"
      >
        <div className="flex items-center gap-3 min-w-0">
          <FloralStepBadge stepNumber={stepNumber} isOpen={isOpen} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-serif font-bold text-[15px] text-[#2C2114] tracking-tight truncate">
                {title}
              </span>
              {badge && (
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isOpen
                      ? 'bg-[#F5EEDB] border-[#D8C094] text-[#7A5722]'
                      : 'bg-white/80 border-[#E4D8BA] text-[#7A634E]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-[11.5px] text-[#7A634E] leading-snug truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LotusOrnament isOpen={isOpen} />
          <span
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-200 ${
              isOpen
                ? 'bg-[#F5EEDB] border-[#D2B684] text-[#7A5722]'
                : 'bg-white border-[#E4D8BA] text-[#7A634E] group-hover:border-[#A77B35] group-hover:text-[#7A5722]'
            }`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </div>
      </button>

      {isOpen && (
        <div>
          <LotusDivider />
          <div className="px-4 sm:px-5 pt-3 pb-5 space-y-4">{children}</div>
        </div>
      )}
    </div>
  );
}
