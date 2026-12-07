'use client';

import React from 'react';
import { parseCoupleNames } from '@/utils/coupleNames';

/**
 * Renders couple names with proportionally scaled connector (`&`, `અને`, `આણિ`, `संग`, etc.)
 * so Indic script connectors match the optical height of Latin serif display fonts cleanly.
 */
export function FormattedCoupleNames({
  names,
  firstName,
  secondName,
  nameJoiner,
  joinerClassName = 'text-[#D6B477]',
}) {
  const { first, second, joiner } = parseCoupleNames(names, {
    firstName,
    secondName,
    nameJoiner,
    fallbackFirst: 'Aarav',
    fallbackSecond: 'Riya',
    defaultJoiner: '&',
  });

  const isLatinJoiner = /^[a-zA-Z&+\s]+$/.test(joiner);

  return (
    <>
      <span>{first}</span>
      {second ? (
        <>
          <span
            className={`inline-block align-baseline mx-1.5 sm:mx-2 font-normal leading-none ${
              isLatinJoiner ? 'font-script text-[0.78em]' : 'font-sans text-[0.58em]'
            } ${joinerClassName}`}
          >
            {joiner}
          </span>
          <span>{second}</span>
        </>
      ) : null}
    </>
  );
}

export default FormattedCoupleNames;
