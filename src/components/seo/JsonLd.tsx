import React from "react";

export function JsonLd({ data }: { data: Record<string, any> | Array<Record<string, any>> }) {
  // Escape `<` so embedded descriptions can never break out of <script type="application/ld+json">
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
