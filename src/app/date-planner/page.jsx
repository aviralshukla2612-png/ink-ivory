"use client";

import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { datePlannerData as defaultData } from "@/data/datePlannerData";
import { RosePetals } from "@/components/common/RosePetals";

// Components
import DatePlannerOpening from "@/components/date-planner/DatePlannerOpening";
import DatePlannerHeader from "@/components/date-planner/DatePlannerHeader";
import DatePlannerHero from "@/components/date-planner/DatePlannerHero";
import RomanticDateBook from "@/components/date-planner/RomanticDateBook";
import DatePlanSummary from "@/components/date-planner/DatePlanSummary";
import FinalDateInvitation from "@/components/date-planner/FinalDateInvitation";
import { suppressStudioReverseSync, useStudioScrollSync } from "@/lib/studio/studioSync";
import { parseCoupleNames } from "@/utils/coupleNames";

export default function DatePlannerPage() {
  const [data, setData] = useState(() => JSON.parse(JSON.stringify(defaultData)));
  const [showOpening, setShowOpening] = useState(true);
  const [isStudio, setIsStudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showInvitationModal, setShowInvitationModal] = useState(false);

  // Audio ref
  const audioRef = useRef(null);

  useStudioScrollSync(
    isStudio && !showOpening,
    [
      { id: "hero", section: "names" },
      { id: "datePlannerHeroPhoto", section: "photo" },
    ],
    [isStudio, showOpening]
  );

  // User planner choices state
  const [plannerState, setPlannerState] = useState({
    date: null,
    timePeriod: "evening",
    timeSlot: "6:30 PM – 8:30 PM",
    activities: ["dinner", "cafe"],
    cuisines: ["italian"],
    movieGenres: ["romantic"],
    movieVenue: "cinema",
    environment: "indoor",
    budget: "moderate",
    location: "citycenter",
    notes: "",
  });

  // Sync query params safely on mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);

    if (params.get("studio") === "1") {
      setIsStudio(true);
    }
    // Skip opening only in Studio editor preview or explicit skipOpening flag (Live Demo plays opening animation!)
    if (params.get("studio") === "1" || params.get("skipOpening") === "true") {
      setShowOpening(false);
    }

    const recipient = params.get("firstName") || params.get("recipient") || params.get("recipientName");
    const sender = params.get("secondName") || params.get("sender") || params.get("senderName");
    const names = params.get("names");
    const heading = params.get("heading") || params.get("headline");
    const description = params.get("description") || params.get("message");
    const eyebrow = params.get("eyebrow");
    const songUrl = params.get("songUrl") || params.get("audioSource");
    const customDate = params.get("date");
    const customTime = params.get("time");
    const customVenue = params.get("venue");
    const qPhotoUrl = params.get("photoUrl");
    const qVenuePhoto = params.get("venuePhoto");
    const qPhotoFit = params.get("photoFit");
    const qPhotoPosX = params.get("photoPosX") || params.get("photoPositionX");
    const qPhotoPosY = params.get("photoPosY") || params.get("photoPositionY");
    const qPhotoScale = params.get("photoScale");

    if (customDate) {
      setPlannerState((prev) => ({ ...prev, date: customDate }));
    }
    if (customTime) {
      setPlannerState((prev) => ({ ...prev, timeSlot: customTime }));
    }
    if (customVenue) {
      setPlannerState((prev) => ({ ...prev, location: customVenue }));
    }

    let storedData = {};
    try {
      const stored = sessionStorage.getItem("ink_ivory_custom_date-planner");
      if (stored) {
        const parsed = JSON.parse(stored);
        storedData = parsed;
        if (parsed.date) setPlannerState((prev) => ({ ...prev, date: parsed.date }));
        if (parsed.time) setPlannerState((prev) => ({ ...prev, timeSlot: parsed.time }));
        if (parsed.venue) setPlannerState((prev) => ({ ...prev, location: parsed.venue }));
      }
    } catch (e) {}

    let rName = recipient !== null ? recipient : (storedData.firstName ?? storedData.recipientName);
    let sName = sender !== null ? sender : (storedData.secondName ?? storedData.senderName);
    let jVal = params.get("nameJoiner") ?? storedData.nameJoiner;
    if (names || storedData.names) {
      const parsed = parseCoupleNames(names || storedData.names, {
        nameJoiner: jVal,
        fallbackFirst: defaultData.recipientName,
        fallbackSecond: defaultData.senderName,
      });
      if (rName === undefined) rName = parsed.first;
      if (sName === undefined) sName = parsed.second;
      if (!jVal) jVal = parsed.joiner;
    }

    setData((prev) => ({
      ...prev,
      recipientName: rName !== undefined ? rName : prev.recipientName,
      senderName: sName !== undefined ? sName : prev.senderName,
      ...(jVal !== undefined ? { nameJoiner: jVal } : {}),
      heading: heading || storedData.headline || prev.heading,
      description: description || storedData.message || prev.description,
      eyebrow: eyebrow || storedData.eyebrow || prev.eyebrow,
      photoUrl: qPhotoUrl || (!String(storedData.photoUrl || "").startsWith("blob:") ? storedData.photoUrl : "") || prev.photoUrl,
      venuePhoto: qVenuePhoto || storedData.venuePhoto || prev.venuePhoto,
      photoFit: qPhotoFit || storedData.photoFit || prev.photoFit,
      photoPositionX: qPhotoPosX ? Number(qPhotoPosX) : (storedData.photoPositionX ?? prev.photoPositionX),
      photoPositionY: qPhotoPosY ? Number(qPhotoPosY) : (storedData.photoPositionY ?? prev.photoPositionY),
      photoScale: qPhotoScale ? Number(qPhotoScale) : (storedData.photoScale ?? prev.photoScale),
      music: {
        ...prev.music,
        src: songUrl || storedData.audioSource || prev.music?.src,
      },
    }));
  }, []);

  // Listen to postMessage for live updates & section focusing from /customize studio
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.action === "pauseAudio") {
        if (audioRef.current) audioRef.current.pause();
        setIsPlaying(false);
        return;
      }
      if (event.data?.action === "resumeAudio") {
        const t = Number(event.data.currentTime);
        const a = audioRef.current;
        if (a) {
          if (Number.isFinite(t) && t > 0 && a.paused) {
            try { a.currentTime = t; } catch {}
          }
          a.play().then(() => setIsPlaying(true)).catch(() => {});
        }
        return;
      }
      if (event.data?.type === "INK_IVORY_FOCUS_SECTION" && event.data?.payload) {
        suppressStudioReverseSync(950);
        setShowOpening(false);
        const sec = event.data.payload.section || "hero";
        setTimeout(() => {
          const id =
            sec === "photo"
              ? "datePlannerHeroPhoto"
              : sec === "letter" || sec === "details"
                ? "hero"
                : "hero";
          const el = document.getElementById(id) || document.getElementById("hero");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 80);
        return;
      }
      if (event.data?.type === "INK_IVORY_CUSTOM_UPDATE" && event.data?.payload) {
        const payload = event.data.payload;

        let rName = payload.firstName !== undefined ? payload.firstName : payload.recipientName;
        let sName = payload.secondName !== undefined ? payload.secondName : payload.senderName;
        let jVal = payload.nameJoiner;
        if (payload.names) {
          const parsed = parseCoupleNames(payload.names, {
            nameJoiner: jVal,
            fallbackFirst: defaultData.recipientName,
            fallbackSecond: defaultData.senderName,
          });
          if (rName === undefined) rName = parsed.first;
          if (sName === undefined) sName = parsed.second;
          if (jVal === undefined) jVal = parsed.joiner;
        }

        const newSongUrl = payload.songUrl || payload.audioSource;
        const newSongTitle = payload.songTitle;

        if (payload.date) {
          setPlannerState((prev) => ({ ...prev, date: payload.date }));
        }
        if (payload.time) {
          setPlannerState((prev) => ({ ...prev, timeSlot: payload.time }));
        }
        if (payload.venue) {
          setPlannerState((prev) => ({ ...prev, location: payload.venue }));
        }

        setData((prev) => ({
          ...prev,
          recipientName: rName !== undefined ? rName : prev.recipientName,
          senderName: sName !== undefined ? sName : prev.senderName,
          ...(jVal !== undefined ? { nameJoiner: jVal } : {}),
          heading: payload.heading || payload.headline || prev.heading,
          description: payload.description || payload.message || prev.description,
          eyebrow: payload.eyebrow || prev.eyebrow,
          photoUrl:
            payload.photoUrl !== undefined && !String(payload.photoUrl).startsWith("blob:")
              ? payload.photoUrl
              : prev.photoUrl,
          venuePhoto: payload.venuePhoto !== undefined ? payload.venuePhoto : prev.venuePhoto,
          photoFit: payload.photoFit || prev.photoFit,
          photoPositionX: payload.photoPositionX !== undefined ? Number(payload.photoPositionX) : prev.photoPositionX,
          photoPositionY: payload.photoPositionY !== undefined ? Number(payload.photoPositionY) : prev.photoPositionY,
          photoScale: payload.photoScale !== undefined ? Number(payload.photoScale) : prev.photoScale,
          music: {
            ...prev.music,
            src: newSongUrl || prev.music?.src,
            title: newSongTitle || prev.music?.title,
          },
        }));

        if (newSongUrl && audioRef.current) {
          audioRef.current.src = newSongUrl;
          if (isPlaying) {
            audioRef.current.play().catch(() => {});
          }
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isPlaying]);

  // Handle music play/pause toggle
  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch((e) => console.log("Audio play blocked", e));
    }
  };

  // Start experience on opening screen click
  const handleOpenInvitation = () => {
    setShowOpening(false);
    if (audioRef.current && !isPlaying) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  // State update handlers
  const handleSelectDate = (dateStr) => {
    setPlannerState((prev) => ({ ...prev, date: dateStr }));
  };

  const handleSelectPeriod = (periodId) => {
    const period = data.timePeriods.find((p) => p.id === periodId);
    setPlannerState((prev) => ({
      ...prev,
      timePeriod: periodId,
      timeSlot: period?.slots?.[0] || "",
    }));
  };

  const handleSelectSlot = (slotStr) => {
    setPlannerState((prev) => ({ ...prev, timeSlot: slotStr }));
  };

  const handleToggleActivity = (activityId) => {
    setPlannerState((prev) => {
      const exists = prev.activities.includes(activityId);
      const next = exists
        ? prev.activities.filter((id) => id !== activityId)
        : [...prev.activities, activityId];
      return { ...prev, activities: next };
    });
  };

  const handleToggleCuisine = (cuisineId) => {
    setPlannerState((prev) => {
      const exists = prev.cuisines.includes(cuisineId);
      const next = exists
        ? prev.cuisines.filter((id) => id !== cuisineId)
        : [...prev.cuisines, cuisineId];
      return { ...prev, cuisines: next };
    });
  };

  const handleSelectEnvironment = (envId) => {
    setPlannerState((prev) => ({ ...prev, environment: envId }));
  };

  const handleChangeNotes = (notesText) => {
    setPlannerState((prev) => ({ ...prev, notes: notesText }));
  };

  const handleReset = () => {
    setPlannerState({
      date: null,
      timePeriod: "evening",
      timeSlot: "6:30 PM – 8:30 PM",
      activities: [],
      cuisines: [],
      movieGenres: [],
      movieVenue: "cinema",
      environment: "indoor",
      budget: "moderate",
      location: "citycenter",
      notes: "",
    });
  };

  const handleNavigate = (id) => {
    if (id === "hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(id) || document.getElementById("planner-book");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleStartPlanning = () => {
    const el = document.getElementById("planner-book");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative min-h-screen bg-[#FFF2ED] text-[#50363A] font-sans antialiased selection:bg-[#B51F3B]/20 selection:text-[#641A2A] overflow-x-hidden no-scrollbar">
      {/* Background Falling Rose Petals */}
      <RosePetals count={18} />

      {/* Background Audio */}
      <audio
        ref={audioRef}
        src={data.music?.src || data.music?.source || "/audio/valentine-theme.mp3"}
        loop
        preload="auto"
      />

      {/* Opening Envelope Experience Screen */}
      <AnimatePresence>
        {showOpening && (
          <DatePlannerOpening
            recipientName={data.recipientName}
            senderName={data.senderName}
            onOpen={handleOpenInvitation}
            onSkip={() => setShowOpening(false)}
          />
        )}
      </AnimatePresence>

      {/* Header Bar */}
      <DatePlannerHeader
        isPlaying={isPlaying}
        onToggleMusic={toggleMusic}
        musicTitle={data.music?.title}
        onNavigate={handleNavigate}
      />

      <main className="relative z-10">
        {/* Hero Section */}
        <DatePlannerHero
          recipientName={data.recipientName}
          senderName={data.senderName}
          date={plannerState.date}
          heading={data.heading}
          eyebrow={data.eyebrow}
          description={data.description}
          photoUrl={data.photoUrl}
          venuePhoto={data.venuePhoto}
          photoFit={data.photoFit}
          photoPositionX={data.photoPositionX}
          photoPositionY={data.photoPositionY}
          photoScale={data.photoScale}
          onStartPlanning={handleStartPlanning}
        />

        {/* Intimate Romantic Date Book (Guided Chapter-by-Chapter) */}
        <RomanticDateBook
          plannerState={plannerState}
          data={data}
          onSelectDate={handleSelectDate}
          onSelectPeriod={handleSelectPeriod}
          onSelectSlot={handleSelectSlot}
          onToggleActivity={handleToggleActivity}
          onToggleCuisine={handleToggleCuisine}
          onSelectEnvironment={handleSelectEnvironment}
          onChangeNotes={handleChangeNotes}
          onReviewPlan={() => setShowInvitationModal(true)}
        />

        {/* Live Blueprint Paper Card */}
        <DatePlanSummary
          plannerState={plannerState}
          data={data}
          onConfirmDate={() => setShowInvitationModal(true)}
          onReset={handleReset}
        />
      </main>

      {/* Celebratory Luxury Love Letter Modal */}
      <FinalDateInvitation
        plannerState={plannerState}
        data={data}
        isOpen={showInvitationModal}
        onClose={() => setShowInvitationModal(false)}
      />

      {/* Simple Luxury Footer */}
      <footer className="py-12 px-4 text-center border-t border-[#E7A5A4]/30 bg-[#FFF9F4] relative z-10">
        <div className="font-serif text-xl text-[#641A2A] font-semibold mb-1">
          You Are Mine
        </div>
        <p className="text-xs text-[#50363A]/60 max-w-sm mx-auto font-sans">
          Crafting unforgettable moments, bespoke digital stationery &amp; celebrations of love.
        </p>
      </footer>
    </div>
  );
}
