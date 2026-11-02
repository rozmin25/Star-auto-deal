"use client";
import { useEffect, useRef, useState } from "react";
import { EnquiryForm, type EnquiryVariant } from "@/components/forms/EnquiryForm";

const btn = "inline-flex min-h-11 items-center justify-center rounded px-5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// "Enquire Now" and "Request Callback" for one specific car. The car is attached by id, so the
// dealership always knows which vehicle the customer means.
export function CarEnquiryPanel({ carId, carTitle, whatsappUrl }: { carId: string; carTitle: string; whatsappUrl: string | null }) {
  const [mode, setMode] = useState<Exclude<EnquiryVariant, "contact"> | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  // The phone bar's "Enquire" link (and any shared #enquire link) opens the enquiry form directly.
  useEffect(() => {
    const check = () => { if (window.location.hash === "#enquire") setMode((m) => m ?? "enquiry"); };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);
  const open = (m: "enquiry" | "callback") => {
    setMode(m);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  return (
    <div id="enquire">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => open("enquiry")} aria-expanded={mode === "enquiry"} className={`${btn} ${mode === "enquiry" ? "bg-accent-dark" : "bg-accent hover:bg-accent-dark"} text-white`}>Enquire Now</button>
        <button type="button" onClick={() => open("callback")} aria-expanded={mode === "callback"} className={`${btn} border border-line-strong hover:bg-subtle`}>Request Callback</button>
      </div>
      {mode && (
        <div ref={panel} className="mt-4 rounded-lg border border-line bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold">{mode === "callback" ? "Request a callback" : "Enquire about this car"}</h2>
          <EnquiryForm
            key={mode} variant={mode} carId={carId} whatsappUrl={whatsappUrl} onCancel={() => setMode(null)}
            defaultMessage={mode === "enquiry" ? `Hello, I am interested in the ${carTitle}. Is it still available?` : ""}
          />
        </div>
      )}
    </div>
  );
}
