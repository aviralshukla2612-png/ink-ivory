import React from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { store } from "@/lib/store";
import { InvitationShareButton } from "@/components/invitation/InvitationShareButton";
import {
  signTemplateRenderToken,
  TEMPLATE_RENDER_TOKEN_PARAM,
} from "@/lib/security/render-token";

// Always render per-request so suspension state & HMAC render tokens stay fresh
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await store.getInvitationBySlug(slug);

  if (!result) {
    return {
      title: "Invitation Not Found — You Are Mine",
      robots: { index: false, follow: false, nocache: true },
    };
  }

  const { publication, template } = result;
  const title = publication.snapshotData?.fields?.headline || template?.title || "Bespoke Invitation";
  const names = publication.snapshotData?.fields?.names || "You are cordially invited";

  return {
    title: `${title} | ${names} — You Are Mine`,
    description: publication.snapshotData?.fields?.message || "A bespoke digital invitation web page.",
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
    openGraph: {
      title: `${title} | ${names}`,
      description: publication.snapshotData?.fields?.message || "Open your exclusive digital invitation.",
      images: [template?.previewImage || "/herobg.png"],
    },
  };
}

export default async function PublicInvitationPage({ params }: Props) {
  const { slug } = await params;
  const result = await store.getInvitationBySlug(slug);

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF2ED] px-4 text-center">
        <div className="max-w-md bg-[#FFF9F4] rounded-3xl p-8 border border-[#E7A5A4]/40 shadow-xl">
          <div className="w-14 h-14 rounded-full bg-[#B51F3B]/10 text-[#B51F3B] flex items-center justify-center mx-auto mb-4 font-serif font-bold text-xl">
            ♡
          </div>
          <h2 className="font-serif text-2xl text-[#641A2A] font-bold mb-2">
            Invitation Not Published
          </h2>
          <p className="text-xs text-[#50363A]/80 leading-relaxed mb-6">
            This invitation link is either inactive, unpublished, or has expired. If you are the creator, please publish your draft from the editor.
          </p>
          <a
            href="/"
            className="inline-block px-6 py-2.5 rounded-full bg-[#641A2A] text-white text-xs font-medium hover:bg-[#B51F3B] transition-colors"
          >
            Visit You Are Mine
          </a>
        </div>
      </div>
    );
  }

  if (result.isSuspended) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1F1916] px-4 text-center">
        <div className="max-w-md bg-[#2A231F] rounded-3xl p-8 border border-[#D4AF37]/30 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] flex items-center justify-center mx-auto mb-4 font-serif font-bold text-xl">
            ✦
          </div>
          <h2 className="font-serif text-2xl text-[#FAF5EE] font-bold mb-2">
            Invitation Temporarily Suspended
          </h2>
          <p className="text-xs text-[#EAD8C8]/80 leading-relaxed mb-6">
            {result.suspensionReason || "This bespoke invitation website has been temporarily suspended by administrative review."}
          </p>
          <a
            href="/"
            className="inline-block px-6 py-2.5 rounded-full bg-[#D4AF37] text-[#1F1916] text-xs font-bold hover:bg-[#E5B942] transition-colors"
          >
            Return to You Are Mine
          </a>
        </div>
      </div>
    );
  }

  const { publication, template, invitation } = result;
  const { snapshotData } = publication;
  const templateId = template?.id || invitation.templateId;

  // Build query string for destination template component
  const searchParams = new URLSearchParams();
  searchParams.set("published", "true");
  searchParams.set("slug", invitation.slug);

  // Map snapshot fields to query params
  if (snapshotData.fields) {
    Object.entries(snapshotData.fields).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (k === "events" && Array.isArray(v) && v.length > 0) {
        try {
          const compactEvents = v.map((ev: any) => ({
            name: ev?.name || "",
            icon: ev?.icon || "",
            date: ev?.date || "",
            time: ev?.time || "",
            venue: ev?.venue || "",
            ...(ev?.photo && typeof ev.photo === "string" && !ev.photo.startsWith("data:")
              ? { photo: ev.photo }
              : {}),
          }));
          searchParams.set("eventsJson", JSON.stringify(compactEvents));
        } catch { }
        return;
      }
      if (typeof v === "object") return;
      const strVal = String(v);
      if (strVal.startsWith("data:") && strVal.length > 1500) return;
      // Strip dangerous URI schemes from URL-type snapshot fields before passing to template iframe
      if (/url$/i.test(k) && /^\s*(?:javascript|vbscript|data:text\/html):/i.test(strVal)) {
        return;
      }
      searchParams.set(k, strVal);
    });
  }

  // Canonical Instagram-Style Audio Start Time & End Time Snapshot Propagation
  const designConfig = (snapshotData as any).designConfig || {};
  const audioStartTime = snapshotData.fields?.audioStartTime ?? designConfig.audioStartTime ?? 0;
  const audioEndTime =
    snapshotData.fields?.audioEndTime ??
    designConfig.audioEndTime ??
    (designConfig.audioClipDuration ? Number(audioStartTime) + Number(designConfig.audioClipDuration) : 0);
  const audioSource =
    snapshotData.customAudioUrl ||
    snapshotData.fields?.audioSource ||
    designConfig.audioSource;

  if (audioSource) {
    searchParams.set("audioSource", String(audioSource));
    searchParams.set("songUrl", String(audioSource));
  }
  const resolvedSongTitle = snapshotData.fields?.songTitle || snapshotData.customAudioTitle;
  if (resolvedSongTitle && !searchParams.has("songTitle")) {
    searchParams.set("songTitle", String(resolvedSongTitle));
  }
  if (audioStartTime !== undefined && audioStartTime !== null) {
    searchParams.set("audioStartTime", String(audioStartTime));
    searchParams.set("audioStart", String(audioStartTime));
  }
  if (audioEndTime) {
    searchParams.set("audioEndTime", String(audioEndTime));
  }

  // Resolve canonical template route path
  let targetPath = "/template-01";
  if (templateId === "tpl-date-planner-07" || template?.liveDemoUrl === "/date-planner") {
    targetPath = "/date-planner";
  } else if (templateId === "tpl-valentine-interactive-05" || template?.liveDemoUrl === "/valentine") {
    targetPath = "/valentine";
  } else if (templateId === "tpl-birthday-botanical-04" || template?.liveDemoUrl === "/birthday") {
    targetPath = "/birthday";
  } else if (
    templateId === "tpl-wedding-sheesh-mahal-11" ||
    template?.slug === "sheesh-mahal-mirror-palace-wedding" ||
    template?.rendererId === "wedding-sheesh-mahal" ||
    template?.liveDemoUrl === "/template-11" ||
    template?.liveDemoUrl === "/template-11.html"
  ) {
    targetPath = "/template-11";
  } else if (
    templateId === "tpl-wedding-storybook-10" ||
    template?.slug === "lotus-temple-animated-wedding" ||
    template?.rendererId === "wedding-storybook-lotus" ||
    template?.liveDemoUrl === "/template-10" ||
    template?.liveDemoUrl === "/template-10.html"
  ) {
    targetPath = "/template-10";
  } else if (
    templateId === "tpl-wedding-editorial-09" ||
    template?.slug === "black-gold-editorial-video" ||
    template?.rendererId === "wedding-editorial-video" ||
    template?.liveDemoUrl === "/template-09" ||
    template?.liveDemoUrl === "/template-09.html"
  ) {
    targetPath = "/template-09";
  } else if (
    templateId === "tpl-wedding-jaipur-08" ||
    template?.slug === "royal-jaipur-palace-story" ||
    template?.rendererId === "wedding-jaipur-story" ||
    template?.liveDemoUrl === "/template-08" ||
    template?.liveDemoUrl === "/template-08.html"
  ) {
    targetPath = "/template-08";
  } else if (
    templateId === "tpl-wedding-mughal-07" ||
    template?.slug === "royal-mughal-archway-wedding" ||
    template?.rendererId === "wedding-mughal-archway" ||
    template?.liveDemoUrl === "/template-07" ||
    template?.liveDemoUrl === "/template-07.html"
  ) {
    targetPath = "/template-07";
  } else if (
    templateId === "tpl-wedding-terrace-06" ||
    template?.slug === "royal-terrace-palace-wedding" ||
    template?.rendererId === "wedding-terrace-palace" ||
    template?.liveDemoUrl === "/template-06" ||
    template?.liveDemoUrl === "/template-06.html"
  ) {
    targetPath = "/template-06";
  } else if (
    templateId === "tpl-wedding-south-indian-05" ||
    template?.slug === "traditional-south-indian-wedding" ||
    template?.rendererId === "wedding-traditional-tamil" ||
    template?.liveDemoUrl === "/template-05" ||
    template?.liveDemoUrl === "/template-05.html"
  ) {
    targetPath = "/template-05";
  } else if (
    templateId === "tpl-wedding-paper-palace-04" ||
    template?.slug === "paper-palace-wedding" ||
    template?.rendererId === "wedding-paper-palace" ||
    template?.liveDemoUrl === "/template-04" ||
    template?.liveDemoUrl === "/template-04.html"
  ) {
    targetPath = "/template-04";
  } else if (
    templateId === "tpl-engagement-garden-03" ||
    template?.liveDemoUrl === "/template-03" ||
    template?.liveDemoUrl === "/template-03.html"
  ) {
    targetPath = "/template-03";
  } else if (
    templateId === "tpl-anniversary-gold-02" ||
    template?.slug === "golden-botanical-anniversary" ||
    template?.liveDemoUrl === "/template-02" ||
    template?.liveDemoUrl === "/template-02.html"
  ) {
    targetPath = "/template-02";
  }

  // Attach tamper-proof server HMAC render token bound to this paid publication's exact snapshot params
  const renderToken = await signTemplateRenderToken({
    pathname: targetPath,
    searchParams,
    kind: "pub",
    ttlMs: 30 * 60 * 1000,
  });
  if (renderToken) {
    searchParams.set(TEMPLATE_RENDER_TOKEN_PARAM, renderToken);
  }
  const targetUrl = `${targetPath}?${searchParams.toString()}`;

  return (
    <div className="fixed inset-0 w-full h-dvh bg-black overflow-hidden">
      {/* Full-bleed responsive iframe presenting the published invitation */}
      <iframe
        src={targetUrl}
        title={template?.title || "Bespoke Invitation"}
        className="w-full h-full border-none"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        allow="autoplay; encrypted-media; clipboard-write"
      />

      {/* Native & Omnichannel Share Button */}
      <InvitationShareButton
        title={template?.title || "Bespoke Invitation"}
        names={snapshotData.fields?.names || "Our Celebration"}
        slug={invitation.slug}
      />

      {/* Floating You Are Mine Watermark Badge */}
      <div className="fixed bottom-4 right-4 z-50">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF9F4]/90 backdrop-blur-md border border-[#E7A5A4]/40 text-[#641A2A] text-[10px] font-serif font-bold shadow-lg hover:bg-white transition-all"
        >
          <span>You Are Mine</span>
          <span className="text-[#B51F3B]">✦</span>
        </a>
      </div>
    </div>
  );
}
