"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import { publicImage } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";

export type CallPerson = { id: string; full_name: string | null; username: string; avatar_path: string | null };
type Kind = "audio" | "video";
type Phase = "outgoing" | "incoming" | "connecting" | "active";
type CallState = { id: string; peer: CallPerson; kind: Kind; role: "caller" | "callee"; phase: Phase };
type CallRow = { id: string; caller_id: string; callee_id: string; kind: Kind; status: string; created_at: string };
type Signal = { id: number; sender_id: string; kind: "offer" | "answer" | "ice"; payload: Record<string, unknown> };

const CallContext = createContext<{ startCall: (person: CallPerson, kind: Kind) => void; busy: boolean }>({
  startCall: () => undefined,
  busy: false,
});
export const useCall = () => useContext(CallContext);

function clock(total: number) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

async function iceServers(): Promise<RTCIceServer[]> {
  try {
    const res = await fetch("/api/turn");
    const data = await res.json();
    if (Array.isArray(data.iceServers)) return data.iceServers;
  } catch {
    // use the free fallback below
  }
  return [{ urls: "stun:stun.cloudflare.com:3478" }];
}

function sendSignal(callId: string, kind: Signal["kind"], payload: object) {
  return createClient().from("call_signals").insert({ call_id: callId, kind, payload }).then(() => undefined);
}

function Face({ person, size }: { person: CallPerson; size: string }) {
  const url = publicImage(person.avatar_path);
  const name = person.full_name || person.username;
  if (url) return <img src={url} alt="" className={`${size} rounded-full object-cover`} />;
  return (
    <span className={`${size} flex items-center justify-center rounded-full bg-blue-100 text-4xl font-bold text-blue-700`}>
      {name[0].toUpperCase()}
    </span>
  );
}

function RoundButton({ label, onClick, className, children }: {
  label: string; onClick: () => void; className: string; children: React.ReactNode;
}) {
  return (
    <button onClick={onClick} aria-label={label} className={`flex h-16 w-16 items-center justify-center rounded-full ${className}`}>
      {children}
    </button>
  );
}

export default function CallProvider({ children }: { children: React.ReactNode }) {
  const [call, setCall] = useState<CallState | null>(null);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const meRef = useRef("");
  const callRef = useRef<CallState | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const seen = useRef<Set<number>>(new Set());
  const ringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lostTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTone = useRef<(() => void) | null>(null);
  const remoteEl = useRef<HTMLVideoElement>(null);
  const localEl = useRef<HTMLVideoElement>(null);
  const handlers = useRef<{ incoming: (r: CallRow) => void; update: (r: CallRow) => void; signal: (s: Signal) => void }>({
    incoming: () => undefined,
    update: () => undefined,
    signal: () => undefined,
  });

  function setActive(next: CallState | null) {
    callRef.current = next;
    setCall(next);
  }

  function flash(text: string) {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 6000);
  }

  function stopRinging() {
    if (stopTone.current) stopTone.current();
    stopTone.current = null;
  }

  function startRinging() {
    stopRinging();
    try {
      const ctx = new AudioContext();
      const beep = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 440;
        gain.gain.value = 0.15;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      };
      beep();
      const id = setInterval(beep, 1500);
      stopTone.current = () => {
        clearInterval(id);
        void ctx.close();
      };
    } catch {
      // the browser may block sound until the page is tapped
    }
    navigator.vibrate?.([300, 200, 300]);
  }

  function cleanup(message?: string) {
    if (ringTimer.current) clearTimeout(ringTimer.current);
    if (lostTimer.current) clearTimeout(lostTimer.current);
    if (tickTimer.current) clearInterval(tickTimer.current);
    ringTimer.current = null;
    lostTimer.current = null;
    tickTimer.current = null;
    stopRinging();
    const peer = peerRef.current;
    if (peer) {
      peer.onicecandidate = null;
      peer.ontrack = null;
      peer.onconnectionstatechange = null;
      peer.close();
    }
    peerRef.current = null;
    localRef.current?.getTracks().forEach((track) => track.stop());
    localRef.current = null;
    pendingIce.current = [];
    seen.current.clear();
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    setSeconds(0);
    setActive(null);
    if (message) flash(message);
  }

  async function endCall(message?: string, status: "ended" | "missed" | "declined" = "ended") {
    const current = callRef.current;
    cleanup(message);
    if (current) await createClient().from("calls").update({ status }).eq("id", current.id);
  }

  function markActive() {
    const current = callRef.current;
    if (!current || current.phase === "active") return;
    stopRinging();
    if (ringTimer.current) clearTimeout(ringTimer.current);
    setActive({ ...current, phase: "active" });
    setSeconds(0);
    tickTimer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  }

  async function makePeer(callId: string, stream: MediaStream) {
    const peer = new RTCPeerConnection({ iceServers: await iceServers() });
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (e) => {
      if (e.candidate) void sendSignal(callId, "ice", e.candidate.toJSON());
    };
    peer.ontrack = (e) => setRemoteStream(e.streams[0] ?? new MediaStream([e.track]));
    peer.onconnectionstatechange = () => {
      if (peerRef.current !== peer) return;
      const state = peer.connectionState;
      if (state === "connected") {
        if (lostTimer.current) clearTimeout(lostTimer.current);
        markActive();
      } else if (state === "failed") {
        void endCall("The call could not connect. These networks may need a relay server.");
      } else if (state === "disconnected") {
        lostTimer.current = setTimeout(() => {
          if (peerRef.current === peer && peer.connectionState !== "connected") void endCall("Connection lost.");
        }, 8000);
      }
    };
    peerRef.current = peer;
    return peer;
  }

  async function flushIce(peer: RTCPeerConnection) {
    const queued = pendingIce.current;
    pendingIce.current = [];
    for (const candidate of queued) {
      try {
        await peer.addIceCandidate(candidate);
      } catch {
        // ignore a bad candidate
      }
    }
  }

  async function handleSignal(row: Signal) {
    const peer = peerRef.current;
    const current = callRef.current;
    if (!peer || !current || row.sender_id === meRef.current || seen.current.has(row.id)) return;
    seen.current.add(row.id);
    try {
      if (row.kind === "offer") {
        await peer.setRemoteDescription(row.payload as unknown as RTCSessionDescriptionInit);
        await flushIce(peer);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await sendSignal(current.id, "answer", { type: answer.type, sdp: answer.sdp });
      } else if (row.kind === "answer") {
        await peer.setRemoteDescription(row.payload as unknown as RTCSessionDescriptionInit);
        await flushIce(peer);
      } else if (peer.remoteDescription) {
        await peer.addIceCandidate(row.payload as unknown as RTCIceCandidateInit);
      } else {
        pendingIce.current.push(row.payload as unknown as RTCIceCandidateInit);
      }
    } catch {
      // a single bad signal should not end the call
    }
  }

  async function getMedia(kind: Kind) {
    return navigator.mediaDevices.getUserMedia({ audio: true, video: kind === "video" ? { facingMode: "user" } : false });
  }

  async function startCall(person: CallPerson, kind: Kind) {
    if (callRef.current) return;
    setNotice("");
    if (typeof RTCPeerConnection === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return flash("Calls are not supported in this browser.");
    }
    let stream: MediaStream;
    try {
      stream = await getMedia(kind);
    } catch {
      return flash(`Allow microphone${kind === "video" ? " and camera" : ""} access to make calls.`);
    }
    const supabase = createClient();
    const { data, error } = await supabase.from("calls").insert({ callee_id: person.id, kind }).select("id").single();
    if (error || !data) {
      stream.getTracks().forEach((track) => track.stop());
      return flash(error?.code === "42501" ? "This person is not accepting calls from you." : error?.message ?? "Could not start the call.");
    }
    localRef.current = stream;
    setLocalStream(stream);
    setActive({ id: data.id, peer: person, kind, role: "caller", phase: "outgoing" });
    try {
      const peer = await makePeer(data.id, stream);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await sendSignal(data.id, "offer", { type: offer.type, sdp: offer.sdp });
    } catch {
      void endCall("Could not start the call.");
      return;
    }
    ringTimer.current = setTimeout(() => {
      if (callRef.current?.id === data.id && callRef.current?.phase === "outgoing") void endCall("No answer.", "missed");
    }, 45000);
  }

  async function accept() {
    const current = callRef.current;
    if (!current || current.phase !== "incoming") return;
    stopRinging();
    if (ringTimer.current) clearTimeout(ringTimer.current);
    let stream: MediaStream;
    try {
      stream = await getMedia(current.kind);
    } catch {
      await endCall("Allow microphone access to answer calls.", "declined");
      return;
    }
    localRef.current = stream;
    setLocalStream(stream);
    setActive({ ...current, phase: "connecting" });
    const supabase = createClient();
    await supabase.from("calls").update({ status: "accepted" }).eq("id", current.id);
    try {
      await makePeer(current.id, stream);
      const { data } = await supabase
        .from("call_signals")
        .select("id, sender_id, kind, payload")
        .eq("call_id", current.id)
        .order("id");
      const rows = (data ?? []) as Signal[];
      for (const row of rows.filter((r) => r.kind === "offer")) await handleSignal(row);
      for (const row of rows.filter((r) => r.kind !== "offer")) await handleSignal(row);
    } catch {
      void endCall("Could not answer the call.");
    }
  }

  async function incoming(row: CallRow) {
    if (row.status !== "ringing" || Date.now() - new Date(row.created_at).getTime() > 60000) return;
    const supabase = createClient();
    if (callRef.current) {
      await supabase.from("calls").update({ status: "declined" }).eq("id", row.id);
      return;
    }
    const { data: caller } = await supabase
      .from("profiles")
      .select("id, full_name, username, avatar_path")
      .eq("id", row.caller_id)
      .maybeSingle();
    if (!caller || callRef.current) return;
    setActive({ id: row.id, peer: caller, kind: row.kind, role: "callee", phase: "incoming" });
    startRinging();
    ringTimer.current = setTimeout(() => {
      if (callRef.current?.id === row.id && callRef.current.phase === "incoming") cleanup("Missed call.");
    }, 50000);
  }

  function update(row: CallRow) {
    const current = callRef.current;
    if (!current || row.id !== current.id) return;
    if (row.status === "accepted" && current.phase === "outgoing") {
      if (ringTimer.current) clearTimeout(ringTimer.current);
      setActive({ ...current, phase: "connecting" });
    } else if (["ended", "declined", "missed"].includes(row.status)) {
      cleanup(
        row.status === "declined"
          ? "Call declined."
          : row.status === "missed"
            ? current.role === "callee" ? "Missed call." : "No answer."
            : "Call ended."
      );
    }
  }

  handlers.current = { incoming, update, signal: handleSignal };

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let stopped = false;
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user || stopped) return;
      const me = data.user.id;
      meRef.current = me;
      channel = supabase
        .channel(`calls-${crypto.randomUUID()}`)
        .on("postgres_changes",
          { event: "INSERT", schema: "public", table: "calls", filter: `callee_id=eq.${me}` },
          (p) => handlers.current.incoming(p.new as unknown as CallRow))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "calls" },
          (p) => handlers.current.update(p.new as unknown as CallRow))
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals" },
          (p) => handlers.current.signal(p.new as unknown as Signal))
        .subscribe();
    });
    return () => {
      stopped = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => () => {
    if (callRef.current) cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (remoteEl.current) remoteEl.current.srcObject = remoteStream;
  }, [remoteStream, call?.phase]);

  useEffect(() => {
    if (localEl.current) localEl.current.srcObject = localStream;
  }, [localStream, call?.phase]);

  function toggleMute() {
    localRef.current?.getAudioTracks().forEach((track) => { track.enabled = muted; });
    setMuted(!muted);
  }

  function toggleCamera() {
    localRef.current?.getVideoTracks().forEach((track) => { track.enabled = cameraOff; });
    setCameraOff(!cameraOff);
  }

  const status =
    call?.phase === "outgoing" ? "Calling..."
    : call?.phase === "incoming" ? (call.kind === "video" ? "Incoming video call" : "Incoming voice call")
    : call?.phase === "connecting" ? "Connecting..."
    : clock(seconds);

  const videoLive = call?.kind === "video" && call.phase === "active";

  return (
    <CallContext.Provider value={{ startCall: (person, kind) => void startCall(person, kind), busy: call !== null }}>
      {children}

      {notice && !call && (
        <div role="status" className="fixed inset-x-4 top-4 z-[70] mx-auto max-w-sm rounded-xl border bg-white p-4 text-sm font-semibold text-slate-900 shadow-lg">
          {notice}
        </div>
      )}

      {call && (
        <div role="dialog" aria-label="Call" className="fixed inset-0 z-[60] flex flex-col bg-slate-900 text-white">
          <video ref={remoteEl} autoPlay playsInline
            className={videoLive ? "absolute inset-0 h-full w-full object-cover" : "absolute h-0 w-0"} />
          {call.kind === "video" && localStream && call.phase !== "incoming" && (
            <video ref={localEl} autoPlay playsInline muted
              className="absolute right-3 top-16 z-10 h-36 w-24 rounded-xl border border-white/30 bg-black object-cover" />
          )}

          <div className={`relative z-10 flex flex-1 flex-col items-center gap-3 p-6 text-center ${videoLive ? "justify-start pt-10" : "justify-center"}`}>
            {!videoLive && <Face person={call.peer} size="h-32 w-32" />}
            <p className="text-2xl font-extrabold drop-shadow">{call.peer.full_name || call.peer.username}</p>
            <p className="text-base text-blue-100 drop-shadow">{status}</p>
          </div>

          <div className="relative z-10 flex items-center justify-center gap-6 pb-[calc(2rem+env(safe-area-inset-bottom,0px))]">
            {call.phase === "incoming" ? (
              <>
                <RoundButton label="Decline" onClick={() => void endCall(undefined, "declined")} className="bg-red-600">
                  <PhoneOff size={28} />
                </RoundButton>
                <RoundButton label="Accept" onClick={() => void accept()} className="bg-green-600">
                  <Phone size={28} />
                </RoundButton>
              </>
            ) : (
              <>
                <RoundButton label={muted ? "Unmute" : "Mute"} onClick={toggleMute} className={muted ? "bg-white text-slate-900" : "bg-white/20"}>
                  {muted ? <MicOff size={26} /> : <Mic size={26} />}
                </RoundButton>
                {call.kind === "video" && (
                  <RoundButton label={cameraOff ? "Turn camera on" : "Turn camera off"} onClick={toggleCamera}
                    className={cameraOff ? "bg-white text-slate-900" : "bg-white/20"}>
                    {cameraOff ? <VideoOff size={26} /> : <Video size={26} />}
                  </RoundButton>
                )}
                <RoundButton label="End call" onClick={() => void endCall()} className="bg-red-600">
                  <PhoneOff size={28} />
                </RoundButton>
              </>
            )}
          </div>
        </div>
      )}
    </CallContext.Provider>
  );
}