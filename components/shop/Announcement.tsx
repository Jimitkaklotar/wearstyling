"use client";
import { useEffect, useState } from "react";

/** Shows the shop's short messages one after another. */
export function Announcement({ messages }: { messages: string[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % messages.length), 4500);
    return () => clearInterval(timer);
  }, [messages.length]);
  if (!messages.length) return null;
  return <div className="announce"><p key={at}>{messages[at % messages.length]}</p></div>;
}
